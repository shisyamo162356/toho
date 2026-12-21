(()=>{"use strict";
const KEY="lantern-extra-spell-records-v1";
let memory=Object.create(null);
function read(){
 try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");if(v&&typeof v==="object"&&!Array.isArray(v))return v;}catch{}
 return memory;
}
const id=(key,ship,practice,d)=>[practice?"practice":"story",ship,key,...(d==="normal"?[]:[d])].join(":");
const num=n=>Number.isSafeInteger(n)&&n>=0?n:0;
function get(key,ship,practice,d="normal",data=read()){
 const v=data[id(key,ship,practice,d)]??{};
 const tries=num(v.tries);return {tries,wins:Math.min(tries,num(v.wins)),best:num(v.best)};
}
function write(key,ship,practice,op,points=0,d="normal"){
 const data=read(),row=get(key,ship,practice,d,data);
 if(op==="attempt")row.tries++;else if(row.wins<row.tries){row.wins++;row.best=Math.max(row.best,points);}
 data[id(key,ship,practice,d)]=row;memory=data;
 try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}
 return row;
}
function bonus(time,elapsed,survival){
 if(survival)return 12000;
 const left=Math.max(0,Math.min(1,1-elapsed/Math.max(1,time)));
 return 100*Math.floor(60+100*left);
}
window.CARDS=Object.freeze({get,write,bonus});
})();
