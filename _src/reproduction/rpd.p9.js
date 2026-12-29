function sync(){RF2.ui(['a'],DF_);if(RF3)RF3.ui(['b'],DF_);for(const p of'ab'){$(p+'Lb').checked=CF.lab;segSet($(p+'Ov'),String(CF.ov));}}
RF2.bind(['a']);for(const p of'ab'){$(p+'Lb').onchange=e=>{CF.lab=e.target.checked;sync();kick();};segOn($(p+'Ov'),v=>{CF.ov=+v;TB=null;RF2.reset();if(RF3)RF3.reset();sync();kick();});}
