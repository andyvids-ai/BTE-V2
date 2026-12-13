// D05-JHP R1: idealised reference mechanics only; NOT a calibrated forecast or safety tool.
// Inputs are SI; aerodynamic force magnitude is NOT automatically upward line tension.
// Constant upward force is an explicit assumption, not derived from wind alone.
function finite(name,x,min=0,strict=false){if(typeof x!=="number"||!Number.isFinite(x)||(strict?x<=min:x<min))throw new RangeError(name+" invalid");return x;}
export function aeroLoad({densityKgM3,apparentWindMps,projectedAreaM2,coefficient}){const rho=finite("density",densityKgM3,0,true),v=finite("apparent wind",apparentWindMps),a=finite("area",projectedAreaM2,0,true),c=finite("coefficient",coefficient);return finite("force",0.5*rho*v*v*a*c);}
export function constantAscent({massKg,verticalTakeoffMps,upwardForceN=0,gravityMps2=9.81}){const m=finite("mass",massKg,0,true),v=finite("vertical velocity",verticalTakeoffMps),f=finite("upward force",upwardForceN),g=finite("gravity",gravityMps2,0,true),decel=g-f/m;if(decel<=0)return {status:"no-finite-apex-in-model",heightM:null,timeToApexS:null};return {status:"idealised",heightM:finite("height",v*v/(2*decel)),timeToApexS:finite("time",v/decel)};}
export function requiredPotentialEnergy({massKg,heightM,gravityMps2=9.81}){return finite("energy",finite("mass",massKg,0,true)*finite("height",heightM)*finite("gravity",gravityMps2,0,true));}
