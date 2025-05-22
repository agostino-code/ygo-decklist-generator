import fs from 'fs';
import path from 'path';
import { PDFDocument, StandardFonts } from 'pdf-lib';

interface User {
    firstname: string;
    lastname: string;
    cardgameid: string;
    country: string;
    eventname: string;
    eventdate: Date;
}

// Function to generate PDF from deck
export interface TypedDeck {
    main: Uint32Array, extra: Uint32Array, side: Uint32Array;
}

interface CardInfo {
    deckType: string;
    // deckType: 'main' | 'extra' | 'side';
    id: string;
    name: string;
    type: string;
    quantity: number;
}

/**
 * Helper to parse YDK file
 * Handles #main, #extra, and !side sections correctly.
 */
function parseYdk(content: string): { deck: TypedDeck } {
    const main: string[] = [];
    const extra: string[] = [];
    const side: string[] = [];
    let section: 'main' | 'extra' | 'side' = 'main';
    content.split('\n').forEach(line => {
        line = line.trim();
        if (line.startsWith('#')) {
            if (line === '#main') section = 'main';
            else if (line === '#extra') section = 'extra';
            // ignore other #comments
            return;
        }
        if (line === '!side') {
            section = 'side';
            return;
        }
        if (/^\d+$/.test(line)) {
            if (section === 'main') main.push(line);
            else if (section === 'extra') extra.push(line);
            else if (section === 'side') side.push(line);
        }
    });
    return {
        deck: {
            main: new Uint32Array(main.map(Number)),
            extra: new Uint32Array(extra.map(Number)),
            side: new Uint32Array(side.map(Number))
        }
    };
}

export function base64ToPasscodes(base64: string): Uint32Array {
    return new Uint32Array(
        Uint8Array.from(
            Buffer.from(base64, "base64")
        ).buffer
    );
}

// Helper to decode YDKE URL
export function parseURL(ydke: string): TypedDeck {
    if (!ydke.startsWith("ydke://")) {
        throw new Error("Unrecognized URL protocol");
    }
    const components = ydke.slice("ydke://".length).split("!");
    if (components.length < 3) {
        throw new Error("Missing ydke URL component");
    }
    return {
        main: base64ToPasscodes(components[0]),
        extra: base64ToPasscodes(components[1]),
        side: base64ToPasscodes(components[2])
    };
}

// Fetch card info from ygoprodeck API
async function fetchCardInfo(id: string) {
    const url = `https://db.ygoprodeck.com/api/v7/cardinfo.php?id=${id}`;
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Failed to fetch card info for ID ${id}`);
    }
    const data = await res.json();
    if (data.data && data.data.length > 0) {
        return data.data[0];
    }
}

//Get card info for all cards in the deck
async function getCardInfos(deck: TypedDeck): Promise<CardInfo[]> {
    // Helper to count occurrences of each card in a deck section
    function countCards(ids: string[]): { [id: string]: number } {
        return ids.reduce((acc, id) => {
            acc[id] = (acc[id] || 0) + 1;
            return acc;
        }, {} as { [id: string]: number });
    }

    const mainCounts = countCards(Array.from(deck.main, id => id.toString()));
    const extraCounts = countCards(Array.from(deck.extra, id => id.toString()));
    const sideCounts = countCards(Array.from(deck.side, id => id.toString()));

    const uniqueMain = Object.keys(mainCounts);
    const uniqueExtra = Object.keys(extraCounts);
    const uniqueSide = Object.keys(sideCounts);

    const cardInfos: CardInfo[] = [];

    // For each deck type, fetch card info for each unique card in that section
    for (const id of uniqueMain) {
        const cardInfo = await fetchCardInfo(id);
        if (cardInfo) {
            cardInfos.push({
                deckType: 'main',
                id: cardInfo.id,
                name: cardInfo.name,
                type: cardInfo.type,
                quantity: mainCounts[id],
            });
        }
    }
    for (const id of uniqueExtra) {
        const cardInfo = await fetchCardInfo(id);
        if (cardInfo) {
            cardInfos.push({
                deckType: 'extra',
                id: cardInfo.id,
                name: cardInfo.name,
                type: cardInfo.type,
                quantity: extraCounts[id],
            });
        }
    }
    for (const id of uniqueSide) {
        const cardInfo = await fetchCardInfo(id);
        if (cardInfo) {
            cardInfos.push({
                deckType: 'side',
                id: cardInfo.id,
                name: cardInfo.name,
                type: cardInfo.type,
                quantity: sideCounts[id],
            });
        }
    }

    return cardInfos;
}
// Generate PDF from deck and user info
async function generatePdf(user: User, deck: TypedDeck, output: string) {
    const cardInfos = await getCardInfos(deck);
    const templatePath = path.join(process.cwd(), 'pdf', 'KDE_DeckList.pdf');
    const formPdfBytes = fs.readFileSync(templatePath);

    const pdfDoc = await PDFDocument.load(formPdfBytes);
    const form = pdfDoc.getForm();

    // form.getFields().forEach(field => {
    //     const fieldName = field.getName();
    //     if (fieldName) {
    //         console.log(`Field name: ${fieldName}`);
    //     }
    // }
    // );
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    form.updateFieldAppearances(helvetica);

    form.getTextField('First  Middle Names').setText(user.firstname);
    const lastnameinitial = user.lastname.charAt(0).toUpperCase();
    form.getTextField('Last Name Initial').setText(lastnameinitial);
    //   form.getTextField('Last Name Initial:').setText('R');
    form.getTextField('Last Names').setText(user.lastname);
    form.getTextField('Country of Residency').setText(user.country);
    form.getTextField('CARD GAME ID').setText(user.cardgameid);
    form.getTextField('Event Name').setText(user.eventname);
    // Set month and day with leading zeros (MM and DD)
    if (user.eventdate) {
        const eventDateObj = new Date(user.eventdate);
        const month = (eventDateObj.getMonth() + 1).toString().padStart(2, '0');
        const day = eventDateObj.getDate().toString().padStart(2, '0');
        form.getTextField('Event Date - Month').setText(month);
        form.getTextField('Event Date - Day').setText(day);
        form.getTextField('Event Date - Year').setText(eventDateObj.getFullYear().toString());
    }
    // Esempio: aggiunta di una carta mostro
    // form.getTextField('Monster 1:').setText('Dark Magician');
    // form.getTextField('Monster Card 1 Count:').setText('3');

    let monstercolumn = 0;
    let monstercount = 0;
    let spellcolumn = 0;
    let spellcount = 0;
    let trapcolumn = 0;
    let trapcount = 0;
    let extracolumn = 0;
    let extracount = 0;
    let sidecolumn = 0;
    let sidecount = 0;

    // for (const cardInfo of cardInfos) {
    //     console.log(`Card: ${cardInfo.name}, Type: ${cardInfo.type}, Deck Type: ${cardInfo.deckType}, Quantity: ${cardInfo.quantity}`);
    // }

    for (const cardInfo of cardInfos) {

        if (cardInfo.deckType === 'main') {
            if (cardInfo.type.includes('Monster')) {
                monstercolumn++;
                form.getTextField(`Monster ${monstercolumn}`).setText(cardInfo.name);
                form.getTextField(`Monster Card ${monstercolumn} Count`).setText(cardInfo.quantity.toString());
                monstercount = monstercount + cardInfo.quantity;
            } else if (cardInfo.type.includes('Spell')) {
                spellcolumn++;
                form.getTextField(`Spell ${spellcolumn}`).setText(cardInfo.name);
                form.getTextField(`Spell Card ${spellcolumn} Count`).setText(cardInfo.quantity.toString());
                spellcount = spellcount + cardInfo.quantity;
            }
            else if (cardInfo.type.includes('Trap')) {
                trapcolumn++;
                form.getTextField(`Trap ${trapcolumn}`).setText(cardInfo.name);
                form.getTextField(`Trap Card ${trapcolumn} Count`).setText(cardInfo.quantity.toString());
                trapcount = trapcount + cardInfo.quantity;
            }
        }

        if (cardInfo.deckType === 'extra') {
            extracolumn++;
            form.getTextField(`Extra Deck ${extracolumn}`).setText(cardInfo.name);
            form.getTextField(`Extra Deck ${extracolumn} Count`).setText(cardInfo.quantity.toString());
            extracount = extracount + cardInfo.quantity;
        }

        if (cardInfo.deckType === 'side') {
            sidecolumn++;
            form.getTextField(`Side Deck ${sidecolumn}`).setText(cardInfo.name);
            form.getTextField(`Side Deck ${sidecolumn} Count`).setText(cardInfo.quantity.toString());
            sidecount = sidecount + cardInfo.quantity;
        }


    }

    // Set the total counts
    form.getTextField('Total Monster Cards').setText(monstercount.toString());
    form.getTextField('Total Spell Cards').setText(spellcount.toString());
    form.getTextField('Total Trap Cards').setText(trapcount.toString());
    form.getTextField('Total Extra Deck').setText(extracount.toString());
    form.getTextField('Total Side Deck').setText(sidecount.toString());
    // Set the total cards
    const maincount = monstercount + spellcount + trapcount

    form.getTextField('Main Deck Total').setText(maincount.toString());



    // Salva il PDF compilato
    const pdfBytes = await pdfDoc.save();
    fs.writeFileSync(output, pdfBytes);
}


// Main function
export async function ydkeOrYdkToPdf(input: string, output: string, user: User) {
    let deck;
    if (input.startsWith('ydke://')) {
        deck = parseURL(input);
    } else if (fs.existsSync(input) && path.extname(input) === '.ydk') {
        const content = fs.readFileSync(input, 'utf-8');
        deck = parseYdk(content).deck; // <-- fix: use .deck
    } else {
        throw new Error('Input must be a ydke:// URL or a .ydk file path');
    }
    await generatePdf(user, deck, output);
}

