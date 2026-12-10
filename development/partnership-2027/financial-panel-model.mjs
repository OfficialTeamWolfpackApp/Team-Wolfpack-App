// Exact GBP input parsing, no floating-point rounding of user-entered decimals.
export function pence(value){
 if(typeof value!=="string"||!/^\d{1,6}(?:\.\d{1,2})?$/.test(value.trim()))throw Error("Enter a positive amount with at most two decimal places.");
 const [whole,fraction=""]=value.trim().split("."),n=Number(whole)*100+Number(fraction.padEnd(2,"0"));
 if(!Number.isSafeInteger(n)||n<1||n>10000000)throw Error("Amount outside supported range.");
 return n;
}
export const money=n=>Number.isSafeInteger(n)?new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format(n/100):"Unavailable";
