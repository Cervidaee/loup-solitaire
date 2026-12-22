const SUPABASE_URL="https://emaffqojvgrqocriunym.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_J6zbLEsabLIp0HALhznHMw_NuSxibPW";
let supabaseClient=null,currentUser=null,cloudTimer=null,characters=[],bestiary=[],selectedBestiaryId=null,selectedCharacterId=null,selectedSaveId=null,activeTab="personnage";
const $=id=>document.getElementById(id);const fields=["hab","end","endMax","or","repas","enemyName","enemyCount","enemyHab","enemyEnd","bonus"];
const disciplines=["Camouflage","Chasse","Sixième Sens","Orientation","Guérison","Maîtrise des armes","Bouclier psychique","Puissance psychique","Communication animale","Maîtrise Psychique de la Matière"];
let state=defaultState();function defaultState(){return {characterName:"",hab:15,end:25,endMax:25,or:0,repas:0,enemyName:"",enemyCount:1,enemyHab:10,enemyEnd:10,bonus:0,weapons:[],items:[],specialItems:[],equippedWeaponIndex:null,masteredWeaponIndex:null,backpackLost:false,notes:[],events:[],fight:null,disciplines:[]}}
function id(){return (crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2))}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function currentCharacter(){return characters.find(c=>c.id===selectedCharacterId)}function currentSave(){let c=currentCharacter();return c?.saves.find(s=>s.id===selectedSaveId)}
function showScreen(which){["loginScreen","charactersScreen","savesScreen","adventureScreen"].forEach(x=>$(x).classList.toggle("hidden",x!==which))}
function updateAccountStatus(t){$("accountStatus").textContent=t}
function normalizeInventoryState(){
 if(!Array.isArray(state.weapons))state.weapons=[];
 if(!Array.isArray(state.items))state.items=[];
 if(!Array.isArray(state.specialItems))state.specialItems=[];
 if(!Array.isArray(state.disciplines))state.disciplines=[];
 if(typeof state.backpackLost!=="boolean")state.backpackLost=false;
 if(!Object.prototype.hasOwnProperty.call(state,"equippedWeaponIndex"))state.equippedWeaponIndex=state.weapons.length?0:null;
 if(!Number.isInteger(state.equippedWeaponIndex)||state.equippedWeaponIndex<0||state.equippedWeaponIndex>=state.weapons.length)state.equippedWeaponIndex=null;
 if(!Number.isInteger(state.masteredWeaponIndex)||state.masteredWeaponIndex<0||state.masteredWeaponIndex>=state.weapons.length)state.masteredWeaponIndex=null;
 state.specialItems=state.specialItems.map(v=>typeof v==="string"?{name:v,description:""}:v).filter(v=>v&&typeof v.name==="string");
}
function collectState(){fields.forEach(k=>state[k]=$(k).value);state.enemyCount=Math.max(1,Math.min(99,Math.floor(+state.enemyCount||1)));state.hab=+state.hab||0;state.end=+state.end||0;state.endMax=+state.endMax||0;state.or=Math.max(0,Math.min(50,+state.or||0));state.repas=Math.max(0,Math.floor(+state.repas||0));state.disciplines=[...document.querySelectorAll(".disc:checked")].map(x=>x.value);normalizeInventoryState()}
function renderDisc(){const el=$("disciplines");el.innerHTML=disciplines.map(d=>`<label><input class="disc" type="checkbox" value="${escapeHtml(d)}" style="width:auto;margin-right:6px" ${state.disciplines.includes(d)?"checked":""}>${escapeHtml(d)}</label>`).join("");el.querySelectorAll(".disc").forEach(x=>x.addEventListener("change",()=>{saveCurrent();renderInventory();renderCharacterStats();refreshCombatPreview()}))}
function backpackUsed(){return (state.items?.length||0)+Math.max(0,+state.repas||0)}
function equipmentModifier(){const hasMastery=state.disciplines?.includes("Maîtrise des armes");if(state.equippedWeaponIndex===null)return -4;if(hasMastery&&state.masteredWeaponIndex===state.equippedWeaponIndex)return 2;return 0}
function equipmentModifierText(){const mod=equipmentModifier();return mod>0?"+2 HABILETÉ — arme portée et maîtrisée":mod<0?"−4 HABILETÉ — combat sans arme":"0 HABILETÉ — arme portée sans maîtrise adaptée"}
function selectedCombatEnemy(){
 const select=$("bestiarySelect"),key=select?.value||selectedBestiaryId;
 const name=($("enemyName")?.value||"").trim().toLocaleLowerCase("fr-FR");
 const selected=bestiary.find(e=>e.id===key);
 if(selected&&(selected.name||"").trim().toLocaleLowerCase("fr-FR")===name)return selected;
 return bestiary.find(e=>(e.name||"").trim().toLocaleLowerCase("fr-FR")===name)||null;
}
function calculateCombatModifiers(enemy=null,round=1){
 const disciplines=state.disciplines||[],weapon=equipmentModifier();
 const immune=!!enemy&&/insensible à la puissance psychique|insensible.*puissance psychique/i.test(enemy.rule||"");
 const psychic=disciplines.includes("Puissance psychique")&&!immune?2:0;
 const manual=Number($("bonus")?.value)||0;
 let enemyRule=0;const key=enemy?.bookKey||"";
 if(key==="mdt2-p45")enemyRule=2;
 else if(key==="mdt2-p78")enemyRule=4;
 else if(key==="mdt2-p191a"||key==="mdt2-p191b")enemyRule=1;
 else if(key==="mdt2-p48"&&!disciplines.includes("Bouclier psychique"))enemyRule=-2;
 else if(key==="mdt2-p431")enemyRule=round===1?2:(!disciplines.includes("Bouclier psychique")?-2:0);
 return {base:Number($("hab")?.value)||0,weapon,psychic,enemyRule,manual,enemyHab:Number($("enemyHab")?.value)||0,immune,_hasShield:disciplines.includes("Bouclier psychique")};
}
function combatQuotient(m){return m.base+m.weapon+m.psychic+m.enemyRule+m.manual-m.enemyHab}
function refreshCombatPreview(){
 const m=calculateCombatModifiers(selectedCombatEnemy(),1);
 if($("quotient"))$("quotient").value=combatQuotient(m);
 if($("combatEquipmentHint"))$("combatEquipmentHint").textContent=`Calcul automatique : arme ${m.weapon>0?"+":""}${m.weapon} · Puissance psychique ${m.psychic>0?"+":""}${m.psychic} · règle de l'ennemi ${m.enemyRule>0?"+":""}${m.enemyRule}. Le champ manuel sert aux circonstances particulières.`;
}
function beginCombatWithAutomaticBonuses(){
 const name=$("enemyName").value.trim()||"Ennemi inconnu",enemy=selectedCombatEnemy();
 const enemyCount=Math.max(1,Math.min(99,Math.floor(+$("enemyCount").value||1)));
 const enemyHab=Math.max(0,+$("enemyHab").value||0),enemyEnd=Math.max(1,+$("enemyEnd").value||1),heroEnd=Math.max(0,+$("end").value||0);
 if(heroEnd<=0){alert("Loup Solitaire n'a plus d'ENDURANCE pour combattre.");return}
 const modifiers=calculateCombatModifiers(enemy,1);modifiers.enemyHab=enemyHab;
 const q=combatQuotient(modifiers);
 state.enemyName=name;state.enemyCount=enemyCount;state.enemyHab=enemyHab;state.enemyEnd=enemyEnd;state.bonus=Number($("bonus").value)||0;
 state.fight={hero:heroEnd,enemy:enemyEnd,enemyName:name,enemyCount,round:1,q,pending:false,lastDie:null,combatModifiers:modifiers,enemyBookKey:enemy?.bookKey||null};
 addEvent("Combat commencé",`${enemyCount} ${name} · HABILETÉ commune ${enemyHab}. Quotient : ${q>0?"+":""}${q}.`,"Combat");
 $("fightSetup").classList.add("hidden");$("fightPanel").classList.remove("hidden");$("assaultResult").classList.add("hidden");updateFight();saveCurrent();
}

function renderInventory(){
 normalizeInventoryState();const locked=!!state.fight;const used=backpackUsed();
 $("weaponCount").textContent=`${state.weapons.length} / 2`;
 $("weapons").innerHTML=state.weapons.map((name,i)=>`<div class="inventory-entry"><div class="inventory-entry-main"><strong>${escapeHtml(name)}</strong><div class="inventory-tags">${state.equippedWeaponIndex===i?'<span class="tag">Portée</span>':''}${state.masteredWeaponIndex===i?'<span class="tag">Maîtrisée</span>':''}</div></div><div class="inventory-entry-actions"><button type="button" data-equip-weapon="${i}" ${locked||state.equippedWeaponIndex===i?'disabled':''}>${state.equippedWeaponIndex===i?'Utilisée':'Utiliser'}</button><button type="button" data-master-weapon="${i}" ${locked||!state.disciplines.includes('Maîtrise des armes')?'disabled':''}>${state.masteredWeaponIndex===i?'Retirer maîtrise':'Maîtriser'}</button><button type="button" class="danger" data-remove-weapon="${i}" ${locked?'disabled':''}>Retirer</button></div></div>`).join("")||'<p class="muted">Aucune arme dans ton équipement.</p>';
 $("addWeapon").disabled=locked||state.weapons.length>=2;
 $("weaponCombatHint").textContent=equipmentModifierText()+(state.disciplines.includes("Maîtrise des armes")?".":". Discipline Maîtrise des armes non sélectionnée.");
 const countLabel=`${used} / 8`;$("backpackCount").textContent=countLabel;$("mealInventoryCount").textContent=String(+state.repas||0);
 $("items").innerHTML=state.items.map((name,i)=>{const potion=String(name).trim().toLocaleLowerCase("fr-FR")==="potion de guérison";return `<div class="inventory-entry"><div class="inventory-entry-main"><strong>${escapeHtml(name)}</strong><span class="muted">1 emplacement</span></div><div class="inventory-entry-actions">${potion?`<button type="button" data-use-potion="${i}" ${locked?'disabled':''}>Utiliser (+4 END)</button>`:''}<button type="button" class="danger" data-remove-item="${i}" ${locked?'disabled':''}>Retirer</button></div></div>`}).join("")||'<p class="muted">Aucun objet dans le sac à dos.</p>';
 $("addItem").disabled=locked||state.backpackLost||used>=8;
 $("addMeal").disabled=locked||state.backpackLost||used>=8;$("removeMeal").disabled=locked||state.repas<=0;$("eatMeal").disabled=locked;
 $("loseBackpack").classList.toggle("hidden",state.backpackLost);$("recoverBackpack").classList.toggle("hidden",!state.backpackLost);$("backpackStatus").textContent=state.backpackLost?"Sac à dos perdu : son contenu a été perdu. Tu ne peux plus collecter d'objets avant d'en retrouver un.":used>8?"Attention : ton inventaire dépasse actuellement la limite de 8 emplacements. Aucun nouvel objet ne peut être ajouté.":`Sac à dos en ta possession — ${Math.max(0,8-used)} emplacement(s) disponible(s).`;
 $("specialItemCount").textContent=`${state.specialItems.length} objet${state.specialItems.length>1?'s':''}`;
 $("specialItems").innerHTML=state.specialItems.map((item,i)=>`<div class="inventory-entry"><div class="inventory-entry-main"><strong>${escapeHtml(item.name)}</strong>${item.description?`<div class="muted">${escapeHtml(item.description)}</div>`:''}</div><div class="inventory-entry-actions"><button type="button" data-edit-special="${i}" ${locked?'disabled':''}>Modifier</button><button type="button" class="danger" data-remove-special="${i}" ${locked?'disabled':''}>Retirer</button></div></div>`).join("")||'<p class="muted">Aucun objet spécial enregistré.</p>';
 $("addSpecialItem").disabled=locked;
 $("goldInventoryCount").textContent=String(+state.or||0);$("addGold").disabled=locked||(+state.or||0)>=50;$("removeGold").disabled=locked||(+state.or||0)<=0;
 $("loseBackpack").disabled=locked||state.backpackLost;$("recoverBackpack").disabled=locked||!state.backpackLost;
 $("combatEquipmentHint").textContent="Équipement : "+equipmentModifierText()+". Ce modificateur est calculé automatiquement au début du combat."; 
 $("weapons").querySelectorAll("[data-equip-weapon]").forEach(b=>b.onclick=()=>{if(state.fight)return;state.equippedWeaponIndex=+b.dataset.equipWeapon;renderInventory();renderCharacterStats();saveCurrent();addEvent("Arme équipée",state.weapons[state.equippedWeaponIndex],"Inventaire")});
 $("weapons").querySelectorAll("[data-master-weapon]").forEach(b=>b.onclick=()=>{if(state.fight||!state.disciplines.includes("Maîtrise des armes"))return;const i=+b.dataset.masterWeapon;state.masteredWeaponIndex=state.masteredWeaponIndex===i?null:i;renderInventory();saveCurrent();addEvent("Maîtrise des armes modifiée",state.masteredWeaponIndex===null?"Aucune arme associée à la maîtrise.":state.weapons[i],"Inventaire")});
 $("weapons").querySelectorAll("[data-remove-weapon]").forEach(b=>b.onclick=()=>{if(state.fight)return;const i=+b.dataset.removeWeapon,removed=state.weapons[i];state.weapons.splice(i,1);if(state.equippedWeaponIndex===i)state.equippedWeaponIndex=null;else if(state.equippedWeaponIndex>i)state.equippedWeaponIndex--;if(state.masteredWeaponIndex===i)state.masteredWeaponIndex=null;else if(state.masteredWeaponIndex>i)state.masteredWeaponIndex--;renderInventory();renderCharacterStats();saveCurrent();addEvent("Arme retirée",removed,"Inventaire")});
 $("items").querySelectorAll("[data-remove-item]").forEach(b=>b.onclick=()=>{if(state.fight)return;const removed=state.items.splice(+b.dataset.removeItem,1)[0];renderInventory();renderCharacterStats();saveCurrent();addEvent("Objet retiré",removed,"Inventaire")});
 $("items").querySelectorAll("[data-use-potion]").forEach(b=>b.onclick=()=>{if(state.fight)return;const i=+b.dataset.usePotion;state.items.splice(i,1);const before=+$('end').value||0,max=+$('endMax').value||0,after=Math.min(max,before+4);$('end').value=after;renderInventory();renderCharacterStats();saveCurrent();addEvent("Potion de guérison utilisée",`ENDURANCE : ${before} → ${after} (+${after-before}).`,"Inventaire")});
 $("specialItems").querySelectorAll("[data-remove-special]").forEach(b=>b.onclick=()=>{if(state.fight)return;const removed=state.specialItems.splice(+b.dataset.removeSpecial,1)[0];renderInventory();saveCurrent();addEvent("Objet spécial retiré",removed.name,"Inventaire")});
 $("specialItems").querySelectorAll("[data-edit-special]").forEach(b=>b.onclick=()=>{if(state.fight)return;const i=+b.dataset.editSpecial,item=state.specialItems[i];openSpecialItem(item.name,item.description,(name,description)=>{state.specialItems[i]={name,description};renderInventory();saveCurrent();addEvent("Objet spécial modifié",name,"Inventaire")})});
 renderCharacterStats();
}
function renderNotes(){const el=$("notesList");el.innerHTML=(state.notes||[]).map((n,i)=>`<div class="slot"><div class="topline"><strong>${n.p?"§ "+escapeHtml(n.p):"Note"} ${escapeHtml(n.t||"")}</strong><button class="danger" data-note="${i}">Supprimer</button></div><p>${escapeHtml(n.n||"")}</p></div>`).join("");el.querySelectorAll("[data-note]").forEach(b=>b.onclick=()=>{state.notes.splice(+b.dataset.note,1);renderNotes();saveCurrent()})}
function renderAutoJournal(){const events=Array.isArray(state.events)?state.events:[];const el=$("autoJournal");if(!el)return;$("eventCount").textContent=`${events.length} événement${events.length>1?"s":""}`;if(!events.length){el.innerHTML='<p class="muted">Aucun événement enregistré pour le moment.</p>';return}el.innerHTML=events.slice().reverse().map(ev=>`<div class="itemrow"><div><strong>${escapeHtml(ev.title||"Événement")}</strong><div class="muted">${new Date(ev.at).toLocaleString("fr-FR")}</div>${ev.detail?`<div>${escapeHtml(ev.detail)}</div>`:""}</div><span class="tag">${escapeHtml(ev.kind||"Aventure")}</span></div>`).join("")}
function addEvent(title,detail="",kind="Aventure"){if(!state)return;if(!Array.isArray(state.events))state.events=[];state.events.push({id:id(),at:new Date().toISOString(),title,detail,kind});if(state.events.length>300)state.events=state.events.slice(-300);renderAutoJournal();saveCurrent()}
function renderAdventure(){if(!Array.isArray(state.events))state.events=[];normalizeInventoryState();fields.forEach(k=>{if(state[k]!==undefined)$(k).value=state[k]});renderDisc();renderInventory();renderNotes();renderAutoJournal();renderBestiary();renderCharacterStats();if(state.fight){$("fightSetup").classList.add("hidden");$("fightPanel").classList.remove("hidden");updateFight(false)}else{$("fightSetup").classList.remove("hidden");$("fightPanel").classList.add("hidden")};showScreen("adventureScreen");$("backToAdventure").classList.add("hidden");showTab(activeTab)}
function renderCharacterStats(){
 normalizeInventoryState();
 const hab=+$("hab").value||0,end=Math.max(0,+$("end").value||0),max=Math.max(0,+$("endMax").value||0),percent=max>0?Math.max(0,Math.min(100,end/max*100)):0;
 $("habDisplay").textContent=hab;$("endDisplay").textContent=end;$("endMaxDisplay").textContent=max;
 const character=currentCharacter();$("characterNameDisplay").textContent=character?.name||state.characterName||"Mon personnage";
 $("repasDisplay").textContent=+$("repas").value||0;$("orDisplay").textContent=+$("or").value||0;
 $("healthPercent").textContent=Math.round(percent)+" %";$("healthBar").style.width=percent+"%";$("healthProgress").setAttribute("aria-valuenow",String(Math.round(percent)));$("healthProgress").classList.toggle("is-low",percent<=30);
 const weapons=Array.isArray(state.weapons)?state.weapons:[],items=Array.isArray(state.items)?state.items:[];
 $("weaponSummary").textContent=weapons.length?weapons.map((w,i)=>`${i===state.equippedWeaponIndex?'✓ ':''}${w}`).join(", "):"Aucune arme";
 const used=items.length+(+$('repas').value||0);$("itemSummary").textContent=used+" / 8 emplacement"+(used>1?"s":"");
 const selected=Array.isArray(state.disciplines)?state.disciplines:[];
 $("disciplineCount").textContent=selected.length+" sélectionnée"+(selected.length>1?"s":"");
 $("disciplineSummary").innerHTML=selected.length?selected.map(d=>`<span class="discipline-pill">${escapeHtml(d)}</span>`).join(""):'<span class="muted">Aucune discipline sélectionnée.</span>';
}
function clampStats(){let max=Math.max(0,+$("endMax").value||0);$("end").value=Math.min(max,Math.max(0,+$("end").value||0));$("or").value=Math.min(50,Math.max(0,+$("or").value||0));renderCharacterStats();saveCurrent()}
function serializeBundle(){return {version:2,characters,bestiary,selectedCharacterId,selectedSaveId}}
function persistLocal(){localStorage.setItem("loneWolfCompanionV2",JSON.stringify(serializeBundle()))}
function saveCurrent(){if(!currentUser||!currentSave())return;collectState();const s=currentSave();s.data=JSON.parse(JSON.stringify(state));s.updatedAt=new Date().toISOString();persistLocal();clearTimeout(cloudTimer);cloudTimer=setTimeout(cloudSave,700);$("saveState").textContent="Progression sauvegardée automatiquement."}
async function cloudSave(){if(!currentUser||!supabaseClient)return;try{const {error}=await supabaseClient.from("lone_wolf_saves").upsert({user_id:currentUser.id,save_data:serializeBundle(),updated_at:new Date().toISOString()},{onConflict:"user_id"});if(error)throw error;updateAccountStatus("Connecté — personnages et sauvegardes synchronisés.")}catch(e){updateAccountStatus("Erreur de sauvegarde en ligne : "+e.message)}}
function makeSnapshot(note=""){collectState();const c=currentCharacter();if(!c)return;const s={id:id(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),note,data:JSON.parse(JSON.stringify(state))};c.saves.unshift(s);c.saves=c.saves.slice(0,3);selectedSaveId=s.id;persistLocal();cloudSave();renderSaves()}
function migrateOldData(raw){if(raw?.version===2&&Array.isArray(raw.characters))return {...raw,bestiary:Array.isArray(raw.bestiary)?raw.bestiary:[]};let old=raw?.save_data||raw||{};if(!old.characterName)return {version:2,characters:[],bestiary:[],selectedCharacterId:null,selectedSaveId:null};let c={id:id(),name:old.characterName,saves:[{id:id(),createdAt:old.updated_at||new Date().toISOString(),updatedAt:old.updated_at||new Date().toISOString(),note:"Sauvegarde récupérée",data:{...defaultState(),...old}}]};return {version:2,characters:[c],bestiary:[],selectedCharacterId:c.id,selectedSaveId:c.saves[0].id}}
async function cloudLoad(){if(!currentUser)return;try{const {data,error}=await supabaseClient.from("lone_wolf_saves").select("save_data").eq("user_id",currentUser.id).maybeSingle();if(error)throw error;let bundle;if(data?.save_data){bundle=migrateOldData(data.save_data);characters=bundle.characters;bestiary=bundle.bestiary||[];selectedCharacterId=bundle.selectedCharacterId;selectedSaveId=bundle.selectedSaveId;if(data.save_data.version!==2||!Array.isArray(data.save_data.bestiary))await cloudSave()}else{let local=JSON.parse(localStorage.getItem("loneWolfCompanionV2")||"null");bundle=migrateOldData(local||{});characters=bundle.characters;bestiary=bundle.bestiary||[];selectedCharacterId=bundle.selectedCharacterId;selectedSaveId=bundle.selectedSaveId;await cloudSave()}if(seedBestiary())await cloudSave();persistLocal();renderBestiary();renderCharacters();showScreen("charactersScreen");updateAccountStatus("Connecté — personnages, sauvegardes et bestiaire chargés.")}catch(e){updateAccountStatus("Erreur de chargement : "+e.message)}}
function renderCharacters(){const el=$("charactersList");if(!characters.length){el.innerHTML='<div class="slot center"><div style="font-size:42px">🐺</div><strong>Aucun personnage pour le moment</strong><p class="muted">Crée ton premier héros pour commencer ton aventure.</p></div>';return}el.innerHTML=characters.map(c=>{let latest=c.saves?.[0],d=latest?.data||{};return `<div class="cardrow"><div class="portrait">🐺</div><div class="cardbody"><strong>${escapeHtml(c.name)}</strong><div class="muted">HABILETÉ ${d.hab??"—"} · ENDURANCE ${d.end??"—"}</div><span class="tag">${c.saves?.length||0} sauvegarde(s)</span></div><button data-open-character="${c.id}">Choisir →</button></div>`}).join("");el.querySelectorAll("[data-open-character]").forEach(b=>b.onclick=()=>{selectedCharacterId=b.dataset.openCharacter;renderSaves();showScreen("savesScreen")})}
function renderSaves(){let c=currentCharacter();if(!c)return;$("savesTitle").textContent="Aventures de "+c.name;const el=$("savesList");if(!c.saves.length){el.innerHTML='<div class="slot center"><strong>Aucune sauvegarde</strong><p class="muted">Crée une première sauvegarde pour commencer.</p></div>';return}el.innerHTML=c.saves.map((s,i)=>`<div class="slot"><div class="topline"><h3>Sauvegarde ${i+1}</h3><span class="tag">${new Date(s.updatedAt).toLocaleDateString("fr-FR")}</span></div><p class="muted">${new Date(s.updatedAt).toLocaleString("fr-FR")}</p><p><strong>${escapeHtml(s.note||"Aucune note — ajoute un repère de lecture")}</strong></p><p class="muted">Habileté : ${s.data.hab??"—"} · Endurance : ${s.data.end??"—"}/${s.data.endMax??"—"}</p><div class="actions"><button class="primary" data-load-save="${s.id}">Reprendre cette aventure</button><button data-edit-save="${s.id}">Modifier la note</button></div></div>`).join("");el.querySelectorAll("[data-load-save]").forEach(b=>b.onclick=()=>{selectedSaveId=b.dataset.loadSave;state=JSON.parse(JSON.stringify(currentSave().data));persistLocal();$("backToAdventure").classList.add("hidden");renderAdventure()});el.querySelectorAll("[data-edit-save]").forEach(b=>b.onclick=()=>{let s=c.saves.find(x=>x.id===b.dataset.editSave);openTextEntry("Modifier la note","Où en es-tu dans l'aventure ?",s.note||"",n=>{s.note=n;s.updatedAt=new Date().toISOString();persistLocal();cloudSave();renderSaves()})})}
let textEntryAction=null;
function openTextEntry(title,label,initialValue,onConfirm){$("textEntryTitle").textContent=title;$("textEntryLabel").textContent=label;$("textEntryInput").value=initialValue||"";textEntryAction=onConfirm;$("textEntryOverlay").classList.remove("hidden");setTimeout(()=>$("textEntryInput").focus(),0)}
function closeTextEntry(){$("textEntryOverlay").classList.add("hidden");textEntryAction=null}
let specialItemAction=null;
function openSpecialItem(name="",description="",onConfirm){$("specialItemName").value=name||"";$("specialItemDescription").value=description||"";specialItemAction=onConfirm;$('specialItemOverlay').classList.remove("hidden");$('specialItemName').focus()}
function closeSpecialItem(){$('specialItemOverlay').classList.add("hidden");specialItemAction=null}
$('specialItemCancel').onclick=closeSpecialItem;
$('specialItemConfirm').onclick=()=>{const name=$('specialItemName').value.trim(),description=$('specialItemDescription').value.trim();if(!name){$('specialItemName').focus();return}const action=specialItemAction;closeSpecialItem();if(action)action(name,description)};
$("textEntryCancel").onclick=closeTextEntry;
$("textEntryConfirm").onclick=()=>{const value=$("textEntryInput").value;const action=textEntryAction;closeTextEntry();if(action)action(value)};
$("textEntryInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("textEntryConfirm").click();if(e.key==="Escape")closeTextEntry()});
$("showCreateCharacter").onclick=()=>{$("createCharacterPanel").classList.remove("hidden");$("characterNameInput").focus()};$("cancelCreate").onclick=()=>$("createCharacterPanel").classList.add("hidden");
$("createCharacter").onclick=()=>{let name=$("characterNameInput").value.trim();if(!name){$("creationResult").textContent="Saisis un nom pour ton personnage.";return}let h=Math.floor(Math.random()*10),e=Math.floor(Math.random()*10);let data={...defaultState(),characterName:name,hab:10+h,end:20+e,endMax:20+e};let c={id:id(),name,saves:[]};characters.push(c);selectedCharacterId=c.id;state=data;let s={id:id(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),note:"Début de l'aventure",data:JSON.parse(JSON.stringify(state))};c.saves.unshift(s);selectedSaveId=s.id;persistLocal();cloudSave();$("characterNameInput").value="";$("createCharacterPanel").classList.add("hidden");$("creationResult").textContent=`HABILETÉ : ${h} + 10 = ${data.hab} · ENDURANCE : ${e} + 20 = ${data.end}`;renderCharacters();renderSaves();renderAdventure();addEvent("Aventure commencée",`Création du personnage ${name}. HABILETÉ ${data.hab} · ENDURANCE ${data.end}/${data.endMax}.`,"Personnage")};
$("backCharacters").onclick=()=>{saveCurrent();$("backToAdventure").classList.add("hidden");renderCharacters();showScreen("charactersScreen")};
$("backToAdventure").onclick=()=>{renderAdventure()};
$("newSave").onclick=()=>openTextEntry("Créer une sauvegarde","Note de progression (ex. : terminé page 301)","",note=>{makeSnapshot(note);renderSaves()});
$("manageSavesButton").onclick=()=>{saveCurrent();if(!currentCharacter())return;renderSaves();$("backToAdventure").classList.remove("hidden");$("settingsOverlay").classList.add("hidden");showScreen("savesScreen")};
$("deleteSelectedCharacter").onclick=()=>{let c=currentCharacter();if(!c||!confirm(`Supprimer ${c.name} et toutes ses sauvegardes ? Cette action est définitive.`))return;characters=characters.filter(x=>x.id!==c.id);selectedCharacterId=null;selectedSaveId=null;persistLocal();cloudSave();renderCharacters();showScreen("charactersScreen")};
function showTab(tab){if(tab==="combat"&&activeTab!=="combat")playCombatSound();if(tab==="combat")refreshCombatPreview();activeTab=tab;if(tab==="inventaire")renderInventory();document.querySelectorAll(".gameTab").forEach(s=>s.classList.toggle("hidden",s.id!==tab));document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab))}document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));

$("addWeapon").onclick=()=>{if(state.fight||state.weapons.length>=2)return;openTextEntry("Ajouter une arme","Nom de l'arme", "",name=>{name=name.trim();if(!name)return;if(state.weapons.length>=2){alert("Tu ne peux pas porter plus de deux armes.");return}state.weapons.push(name);if(state.equippedWeaponIndex===null)state.equippedWeaponIndex=state.weapons.length-1;renderInventory();saveCurrent();addEvent("Arme ajoutée",name,"Inventaire")})};
$("addItem").onclick=()=>{if(state.fight||state.backpackLost)return;if(backpackUsed()>=8){alert("Le sac à dos est plein : 8 emplacements maximum, repas compris.");return}openTextEntry("Ajouter un objet","Nom de l'objet", "",name=>{name=name.trim();if(!name)return;if(state.backpackLost||backpackUsed()>=8){alert("Aucun emplacement disponible dans le sac à dos.");return}state.items.push(name);renderInventory();saveCurrent();addEvent("Objet ajouté",name,"Inventaire")})};
$("addMeal").onclick=()=>{if(state.fight||state.backpackLost||backpackUsed()>=8)return;state.repas=(+state.repas||0)+1;$('repas').value=state.repas;renderInventory();saveCurrent();addEvent("Repas ajouté","Un repas a été ajouté au sac à dos.","Inventaire")};
$("removeMeal").onclick=()=>{if(state.fight||state.repas<=0)return;state.repas--; $('repas').value=state.repas;renderInventory();saveCurrent();addEvent("Repas retiré","Un repas a été retiré du sac à dos.","Inventaire")};
$("eatMeal").onclick=()=>{if(state.fight)return;if(state.disciplines.includes("Chasse")){addEvent("Repas", "Grâce à la discipline Chasse, aucun repas n'est consommé.","Inventaire");alert("Grâce à la Chasse, tu n'as pas besoin de supprimer un repas.");return}if(state.repas>0){state.repas--; $('repas').value=state.repas;renderInventory();saveCurrent();addEvent("Repas consommé","Un repas a été retiré du sac à dos.","Inventaire");return}const before=+$('end').value||0,after=Math.max(0,before-3);$('end').value=after;renderCharacterStats();saveCurrent();addEvent("Repas manquant",`ENDURANCE : ${before} → ${after} (−${before-after}).`,"Inventaire")};
$("loseBackpack").onclick=()=>{if(state.fight||state.backpackLost)return;if(!confirm("Perdre le sac à dos ? Tous les objets et repas qu'il contient seront perdus."))return;state.items=[];state.repas=0;$('repas').value=0;state.backpackLost=true;renderInventory();saveCurrent();addEvent("Sac à dos perdu","Tous les objets et repas contenus dans le sac ont été perdus.","Inventaire")};
$("recoverBackpack").onclick=()=>{if(state.fight||!state.backpackLost)return;state.backpackLost=false;renderInventory();saveCurrent();addEvent("Nouveau sac à dos","Un nouveau sac à dos a été récupéré.","Inventaire")};
$("addSpecialItem").onclick=()=>{if(state.fight)return;openSpecialItem("","",(name,description)=>{state.specialItems.push({name,description});renderInventory();saveCurrent();addEvent("Objet spécial ajouté",name+(description?" — "+description:""),"Inventaire")})};
$("addGold").onclick=()=>{if(state.fight||state.or>=50)return;state.or=Math.min(50,(+state.or||0)+1);$('or').value=state.or;renderInventory();renderCharacterStats();saveCurrent();addEvent("Pièce d'or ajoutée","+1 PO","Inventaire")};
$("removeGold").onclick=()=>{if(state.fight||state.or<=0)return;state.or=Math.max(0,(+state.or||0)-1);$('or').value=state.or;renderInventory();renderCharacterStats();saveCurrent();addEvent("Pièce d'or dépensée","−1 PO","Inventaire")};
$('specialItemDescription').addEventListener('keydown',e=>{if(e.key==='Escape')closeSpecialItem()});
fields.slice(0,5).forEach(k=>$(k).addEventListener("input",()=>{if(k==="or")$("or").value=Math.max(0,Math.min(50,+$("or").value||0));if(k==="repas")$("repas").value=Math.min(Math.max(0,8-(state.items?.length||0)),Math.max(0,Math.floor(+$("repas").value||0)));saveCurrent();renderInventory();renderCharacterStats()}));
const statLabels={hab:"HABILETÉ",end:"ENDURANCE",endMax:"ENDURANCE maximale",or:"Pièces d’or",repas:"Repas"};fields.slice(0,5).forEach(k=>$(k).addEventListener("change",()=>addEvent(`${statLabels[k]} modifiée`,String($(k).value),"Personnage")));["hab","enemyHab","enemyEnd","bonus","enemyName","enemyCount"].forEach(k=>$(k).addEventListener("input",()=>{refreshCombatPreview();saveCurrent()}));

$("bestiarySelect")?.addEventListener("change",()=>setTimeout(refreshCombatPreview,0));
$("startFight").addEventListener("click",event=>{event.preventDefault();event.stopImmediatePropagation();beginCombatWithAutomaticBonuses()},true);
refreshCombatPreview();
