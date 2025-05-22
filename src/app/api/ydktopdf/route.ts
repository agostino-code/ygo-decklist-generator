import { NextRequest, NextResponse } from 'next/server';
import { ydkeOrYdkToPdf } from '@/lib/ydktopdf';
import fs from 'fs/promises';
import path from 'path';
import { userParser } from '@/types/global';
import fsSync from 'fs';

export async function POST(req: NextRequest) {
    try {
  const id = crypto.randomUUID();

  //   const tmpDir = path.join('.', 'tmp');
  // // Crea la cartella tmp se non esiste
  // if (!fsSync.existsSync(tmpDir)) {
  //   await fs.mkdir(tmpDir);
  // }

    // Path assoluto per la cartella tmp
  const tmpDir = path.join(process.cwd(), 'tmp');
  if (!fsSync.existsSync(tmpDir)) {
    await fs.mkdir(tmpDir);
  }

  const formData = await req.formData();
  const file = formData.get('file') as File;
  const ydkeLink = formData.get('ydkeLink')?.toString() || '';

  const user = userParser({
    firstname: formData.get('firstname')?.toString() || '',
    lastname: formData.get('lastname')?.toString() || '',
    cardgameid: formData.get('cardgameid')?.toString() || '',
    country: formData.get('country')?.toString() || '',
    eventname: formData.get('eventname')?.toString() || '',
    eventdate: formData.get('eventdate') || null,
  });

  let inputPathOrUrl = '';
  if (file && file.size > 0) {
    // Save file and use as input
    inputPathOrUrl = path.join(tmpDir, `${id}.ydk`);
    const arrayBuffer = await file.arrayBuffer();
    await fs.writeFile(inputPathOrUrl, Buffer.from(arrayBuffer));
  } else if (ydkeLink.startsWith('ydke://')) {
    // Use ydkeLink directly
    inputPathOrUrl = ydkeLink;
  } else {
    return NextResponse.json({ error: 'No file or ydke link provided' }, { status: 400 });
  }

  const outputPdfPath = path.join(tmpDir, `${id}.pdf`);
  await ydkeOrYdkToPdf(inputPathOrUrl, outputPdfPath, user);

  const pdfBuffer = await fs.readFile(outputPdfPath);

  // Clean up
  if (file && file.size > 0) await fs.unlink(inputPathOrUrl);
  await fs.unlink(outputPdfPath);

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="decklist.pdf"',
    },
  });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}