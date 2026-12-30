const fs=require('fs'), path=require('path');
const FILE=path.join(__dirname,'save.json');
let db={}; try{db=JSON.parse(fs.readFileSync(FILE))}catch(e){if(e.code!=='ENOENT')throw e}
exports.profile=t=>db[t]||(db[t]={coins:0,machines:0,floors:0});
exports.write=()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(db));fs.renameSync(FILE+'.tmp',FILE)};
