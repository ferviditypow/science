function sync(){RC2.ui(['a'],DC_);if(RC3)RC3.ui(['b'],DC_);RG2.ui(['c'],DG_);if(RG3)RG3.ui(['d'],DG_);RL2.ui(['e'],DL_);if(RL3)RL3.ui(['f'],DL_);for(const p of'abcdef')$(p+'Lb').checked=CF.lab;}
RC2.bind(['a']);RG2.bind(['c']);RL2.bind(['e']);for(const p of'abcdef')$(p+'Lb').onchange=e=>{CF.lab=e.target.checked;sync();kick();};
