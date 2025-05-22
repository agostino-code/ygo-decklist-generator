export interface User {
  firstname: string;
  lastname: string;
  cardgameid: string;
  country: string;
  eventname: string;
  eventdate: Date;
}

export function userParser(obj: Record<string, unknown>): User {
  return {
    firstname: obj.firstname as string,
    lastname: obj.lastname as string,
    cardgameid: obj.cardgameid as string,
    country: obj.country as string,
    eventname: obj.eventname as string,
    eventdate: obj.eventdate as Date
  };
}