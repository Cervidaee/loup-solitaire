const starterBestiary=[
 {bookKey:"mdt2-p45",name:"Giaks profanateurs",hab:14,end:15,count:2,paragraph:45,rule:"Deux Giaks attaquent ensemble. Votre HABILETÉ bénéficie de +2 pendant tout le combat."},
 {bookKey:"mdt2-p48",name:"Vordak & Kraan",hab:17,end:25,count:1,paragraph:48,rule:"Sans le Bouclier Psychique : HABILETÉ de Loup Solitaire −2 pendant tout le combat."},
 {bookKey:"mdt2-p78",name:"Giak perfide blessé",hab:9,end:9,count:1,paragraph:78,rule:"Loup Solitaire bénéficie de +4 HABILETÉ pendant tout le combat (ennemi déjà blessé)."},
 {bookKey:"mdt2-p117",name:"Giak des troupes d'assaut",hab:14,end:12,count:1,paragraph:117,rule:"Aucune particularité de combat supplémentaire indiquée."},
 {bookKey:"mdt2-p190",name:"Giak de l'embuscade",hab:12,end:14,count:1,paragraph:190,rule:"Condition de victoire liée au nombre d'assauts : voir le paragraphe 190."},
 {bookKey:"mdt2-p191a",name:"Premier Giak (paragraphe 191)",hab:13,end:10,count:1,paragraph:191,rule:"Deux adversaires affrontés tour à tour. Loup Solitaire bénéficie de +1 HABILETÉ pendant ce combat."},
 {bookKey:"mdt2-p191b",name:"Second Giak (paragraphe 191)",hab:12,end:10,count:1,paragraph:191,rule:"Deux adversaires affrontés tour à tour. Loup Solitaire bénéficie de +1 HABILETÉ pendant ce combat."},
 {bookKey:"mdt2-p194a",name:"Premier lancier Giak des escadrons Kraan",hab:13,end:10,count:1,paragraph:194,rule:"Deux adversaires affrontés l'un après l'autre."},
 {bookKey:"mdt2-p194b",name:"Second lancier Giak des escadrons Kraan",hab:12,end:10,count:1,paragraph:194,rule:"Deux adversaires affrontés l'un après l'autre."},
 {bookKey:"mdt2-p318",name:"Giak des troupes d'assaut",hab:14,end:12,count:1,paragraph:318,rule:"Aucune particularité de combat supplémentaire indiquée."},
 {bookKey:"mdt2-p320",name:"Trois Giaks des troupes d'assaut",hab:15,end:19,count:3,paragraph:320,rule:"Trois adversaires combattus comme un groupe. Fuite interdite."},
 {bookKey:"mdt2-p370",name:"Drakkar",hab:15,end:23,count:1,paragraph:370,rule:"Combat jusqu'à la mort de l'un des deux adversaires."},
 {bookKey:"mdt2-p374",name:"Deux Giaks des troupes d'assaut",hab:14,end:16,count:2,paragraph:374,rule:"Deux ennemis attaquent simultanément."},
 {bookKey:"mdt2-p386",name:"Sergent Giak",hab:14,end:16,count:1,paragraph:386,rule:"Aucune particularité de combat supplémentaire indiquée."},
 {bookKey:"mdt2-p387",name:"Gourgaz",hab:20,end:30,count:1,paragraph:387,rule:"Insensible à la Puissance Psychique."},
 {bookKey:"mdt2-p388",name:"Nymphes de guêpes d'Antah",hab:12,end:8,count:1,paragraph:388,rule:"Les pertes d'ENDURANCE de Loup Solitaire sont réduites de moitié, arrondies à l'entier inférieur."},
 {bookKey:"mdt2-p430",name:"Deux Giaks des troupes d'assaut (fléau et hache)",hab:16,end:14,count:2,paragraph:430,rule:"Deux adversaires combattus simultanément."},
 {bookKey:"mdt2-p431",name:"Vordak",hab:17,end:25,count:1,paragraph:431,rule:"+2 HABILETÉ pour Loup Solitaire au premier assaut. Vordak insensible à la Puissance Psychique. Sans Bouclier Psychique : −2 HABILETÉ à partir du deuxième assaut."},
 {bookKey:"mdt2-p435",name:"Sentinelles Giaks",hab:16,end:16,count:2,paragraph:435,rule:"Les Giaks ne perdent aucun point d'ENDURANCE au premier assaut."},
 {bookKey:"mdt2-p469",name:"Drakkar & Giaks",hab:16,end:25,count:3,paragraph:469,rule:"Trois ennemis combattus comme un seul adversaire."}
];
function seedBestiary(){let changed=false;for(const item of starterBestiary){let found=bestiary.find(e=>e.bookKey===item.bookKey);if(!found){found=bestiary.find(e=>e.name===item.name&&Number(e.hab)===item.hab&&Number(e.end)===item.end)}if(found){if(!found.bookKey){Object.assign(found,item);changed=true}}else{bestiary.push({id:id(),...item});changed=true}}return changed}
function renderBestiary(){
 const select=$("bestiarySelect");
 if(!select)return;
 const keep=selectedBestiaryId||select.value;
 const query=($("bestiarySearch")?.value||"").trim().toLocaleLowerCase("fr");
 const byParagraph=(a,b)=>{
  const pa=Number(a.paragraph)||Number.MAX_SAFE_INTEGER;
  const pb=Number(b.paragraph)||Number.MAX_SAFE_INTEGER;
  return pa-pb||(a.name||"").localeCompare(b.name||"","fr");
 };
 const filtered=bestiary.slice().sort(byParagraph).filter(e=>
  !query||(e.name||"").toLocaleLowerCase("fr").includes(query)||String(e.paragraph||"").includes(query)
 );
 const groups=new Map();
 for(const e of filtered){
  const key=e.paragraph?`§${e.paragraph}`:"Sans numéro de paragraphe";
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(e);
 }
 const options=[...groups.entries()].map(([label,entries])=>
  `<optgroup label="${escapeHtml(label)}">${entries.map(e=>`<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)} · HAB ${e.hab} · END ${e.end}${Number(e.count)>1?` · ${e.count} ennemis`:""}</option>`).join("")}</optgroup>`
 ).join("");
 select.innerHTML='<option value="">— Choisir un ennemi —</option>'+options;
 if(keep&&filtered.some(e=>e.id===keep))select.value=keep;
 else{select.value="";selectedBestiaryId=null}
 const selected=bestiary.find(e=>e.id===select.value);
 $("bestiaryDetail").textContent=selected?`${selected.paragraph?`Paragraphe ${selected.paragraph} · `:""}${selected.count>1?`${selected.count} adversaires · `:""}${selected.rule||"Aucune particularité enregistrée."}`:"Choisis un ennemi pour afficher ses particularités.";
 $("bestiaryInfo").textContent=`${bestiary.length} fiche${bestiary.length>1?"s":""} disponible${bestiary.length>1?"s":""}, classée${bestiary.length>1?"s":""} par numéro de paragraphe. Les fiches sans numéro sont placées à la fin.`;
}
function getBestiaryForm(){const name=$("enemyName").value.trim(),hab=Number($("enemyHab").value),end=Number($("enemyEnd").value);if(!name){alert("Saisis le nom de l'ennemi.");return null}if(!Number.isFinite(hab)||hab<0||!Number.isFinite(end)||end<1){alert("Vérifie l'HABILETÉ et l'ENDURANCE de l'ennemi.");return null}return {name,hab:Math.floor(hab),end:Math.floor(end),count:Math.max(1,Math.min(99,Math.floor(+$("enemyCount").value||1)))}}
function persistBestiary(){persistLocal();cloudSave();renderBestiary()}
$("bestiarySearch").addEventListener("input",()=>{selectedBestiaryId=null;renderBestiary()});$("bestiarySelect").addEventListener("change",()=>{const e=bestiary.find(x=>x.id===$("bestiarySelect").value);selectedBestiaryId=e?.id||null;if(e){$("enemyName").value=e.name;$("enemyHab").value=e.hab;$("enemyEnd").value=e.end;$("enemyCount").value=e.count||1;$("quotient").value=(+$('hab').value||0)+(+$('bonus').value||0)-e.hab;renderBestiary();saveCurrent()}});
$("saveEnemyToBestiary").onclick=()=>{const data=getBestiaryForm();if(!data)return;const existing=bestiary.find(e=>e.name.toLocaleLowerCase("fr")===data.name.toLocaleLowerCase("fr"));if(existing){if(!confirm(`« ${existing.name} » existe déjà. Mettre à jour cette fiche avec les caractéristiques saisies ?`))return;Object.assign(existing,data);selectedBestiaryId=existing.id}else{const entry={id:id(),...data};bestiary.push(entry);selectedBestiaryId=entry.id}persistBestiary();$("bestiarySelect").value=selectedBestiaryId;renderBestiary();alert("Ennemi enregistré dans ton bestiaire.")};
$("editBestiaryEnemy").onclick=()=>{const e=bestiary.find(x=>x.id===$("bestiarySelect").value);if(!e)return alert("Choisis d'abord une fiche dans le bestiaire.");const data=getBestiaryForm();if(!data)return;Object.assign(e,data);selectedBestiaryId=e.id;persistBestiary();$("bestiarySelect").value=e.id;renderBestiary();alert("Fiche du bestiaire mise à jour.")};
$("startFight").onclick=()=>{const name=$("enemyName").value.trim()||"Ennemi inconnu",enemyCount=Math.max(1,Math.min(99,Math.floor(+$("enemyCount").value||1))),enemyHab=Math.max(0,+$("enemyHab").value||0),enemyEnd=Math.max(1,+$("enemyEnd").value||1),heroEnd=Math.max(0,+$("end").value||0),q=(+$('hab').value||0)+(+$('bonus').value||0)-enemyHab;if(heroEnd<=0)return alert("Loup Solitaire n'a plus d'ENDURANCE pour combattre.");state.enemyName=name;state.enemyCount=enemyCount;state.enemyHab=enemyHab;state.enemyEnd=enemyEnd;state.bonus=+$('bonus').value||0;state.fight={hero:heroEnd,enemy:enemyEnd,enemyName:name,enemyCount,round:1,q,pending:false,lastDie:null};addEvent("Combat commencé",`${enemyCount} ${name} · HABILETÉ commune ${enemyHab}, ENDURANCE commune ${enemyEnd}. Quotient d’Attaque : ${q>0?"+":""}${q}.`,"Combat");$("fightSetup").classList.add("hidden");$("fightPanel").classList.remove("hidden");$("assaultResult").classList.add("hidden");updateFight();saveCurrent()};
