function sync(){RF2.ui(['a'],DF_);if(RF3)RF3.ui(['b'],DF_);RA2.ui(['c'],DA_);if(RA3)RA3.ui(['d'],DA_);for(const p of'ab')segSet($(p+'Ov'),String(CF.ov));for(const p of'cd')segSet($(p+'An'),CF.an);for(const p of'abcd')$(p+'Lb').checked=CF.lab;}
RF2.bind(['a']);RA2.bind(['c']);for(const p of'abcd')$(p+'Lb').onchange=e=>{CF.lab=e.target.checked;sync();kick();};for(const p of'ab')segOn($(p+'Ov'),v=>{CF.ov=+v;TB=null;RF2.reset();if(RF3)RF3.reset();sync();kick();});
for(const p of'cd')segOn($(p+'An'),v=>{CF.an=v;RA2.reset();if(RA3)RA3.reset();sync();kick();});
