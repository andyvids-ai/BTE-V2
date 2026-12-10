// BTE category planning prototype, not a surveyed geometry engine or flight predictor.
// x right, y landward; rider views from shore facing sea. Latest rider table overrides older labels only in this module.
const table={
  "barassie": {
    "name": "Barassie",
    "winds": [
      "S",
      "SW",
      "W",
      "NW",
      "N"
    ]
  },
  "troon": {
    "name": "Troon South Beach",
    "winds": [
      "S",
      "SW",
      "W",
      "NW",
      "N"
    ]
  },
  "ardeer": {
    "name": "Ardeer",
    "winds": [
      "SE",
      "S",
      "WSW",
      "NW",
      "NNW"
    ],
    "provisional": [
      "NW",
      "NNW"
    ]
  }
};
const sectors=["cross-shore left","cross-onshore left","onshore","cross-onshore right","cross-shore right"];
const compass=["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
function view(beachId,windLabel){
 if(!Object.hasOwn(table,beachId))throw new RangeError("Unknown beach");
 const beach=table[beachId],i=beach.winds.indexOf(windLabel);
 if(i<0)return {status:"unclassified",beachId,windLabel};
 const a=(i-2)*Math.PI/4, clean=x=>Math.abs(x)<1e-12?0:x;
 const wind={x:clean(-Math.sin(a)),y:clean(Math.cos(a))};
 const approach={x:-wind.y,y:wind.x};
 const k=Math.PI/6,carve={x:clean(approach.x*Math.cos(k)-wind.x*Math.sin(k)),y:clean(approach.y*Math.cos(k)-wind.y*Math.sin(k))};
 return {status:"schematic",beachId,windLabel,sector:sectors[i],provisional:!!beach.provisional?.includes(windLabel),wind,approach,carve,drift:{...wind},landingHeading:{...wind},actualFlight:null,actualLanding:null,stance:"goofy",tack:"preferred right-foot-leading heelside",note:"Category schematic; crosswind approach, illustrative 30-degree upwind carve and downwind landing-heading reference; no trajectory or safety prediction."};
}

function fromSnapshot(selection,snapshot){
 if(!selection||!Object.hasOwn(table,selection.beachId)||typeof selection.validAt!=="string"||!selection.validAt.endsWith("Z")||!Number.isFinite(Date.parse(selection.validAt)))throw new TypeError("Select beach and UTC timestamp");
 if(!snapshot||snapshot.beachId!==selection.beachId||typeof snapshot.validAt!=="string"||!snapshot.validAt.endsWith("Z")||Date.parse(snapshot.validAt)!==Date.parse(selection.validAt))return {status:"missing-or-mismatched",view:null};
 if(!["observation","forecast"].includes(snapshot.kind)||typeof snapshot.source!=="string"||!snapshot.source.trim()||typeof snapshot.windFrom!=="number"||!Number.isFinite(snapshot.windFrom)||snapshot.windFrom<0||snapshot.windFrom>=360)return {status:"invalid-weather",view:null};
 if(snapshot.kind==="forecast"&&(typeof snapshot.issuedAt!=="string"||!snapshot.issuedAt.endsWith("Z")||!Number.isFinite(Date.parse(snapshot.issuedAt))||Date.parse(snapshot.issuedAt)>Date.parse(snapshot.validAt)))return {status:"invalid-forecast-provenance",view:null};
 const label=compass[Math.round(snapshot.windFrom/22.5)%16],v=view(selection.beachId,label);
 return {status:v.status,validAt:selection.validAt,weather:{...snapshot},windLabel:label,view:v.status==="schematic"?v:null};
}
export {view,fromSnapshot};
