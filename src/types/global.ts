export interface User {
  firstname: string;
  lastname: string;
  cardgameid: string;
  country: string;
  eventname: string;
  eventdate: Date;
}

export function userParser(obj: any): User {
  return {
    firstname: obj.firstname,
    lastname: obj.lastname,
    cardgameid: obj.cardgameid,
    country: obj.country,
    eventname: obj.eventname,
    eventdate: obj.eventdate
  };
}