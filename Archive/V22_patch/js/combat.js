// Table des Coups Portés transcrite depuis la photo fournie par l'utilisateur.
// Chaque case contient les pertes E (ennemi) et LS (Loup Solitaire).
// Les lignes suivent l'ordre imprimé : 1,2,3,4,5,6,7,8,9,0.
// Corrections confirmées : hasard 6 / -10/-9 = E -3 LS -6 ; -8/-7 = E -3 LS -5 ; -6/-5 = E -5 LS -4.
// Hasard 8 / -4/-3 = E -8 LS -1.
const HIT_TABLE_NEG = [
 [[0,'T'],[0,'T'],[0,-8],[0,-6],[-1,-6],[-2,-5]],
 [[0,'T'],[0,-8],[0,-7],[-1,-6],[-2,-5],[-3,-5]],
 [[0,-8],[0,-7],[-1,-6],[-2,-5],[-3,-5],[-4,-4]],
 [[0,-8],[-1,-7],[-2,-6],[-3,-5],[-4,-4],[-5,-4]],
 [[-1,-7],[-2,-6],[-3,-5],[-4,-4],[-5,-4],[-6,-3]],
 [[-2,-6],[-3,-6],[-3,-5],[-5,-4],[-6,-3],[-7,-2]], // hasard 6 : corrections vérifiées par l'utilisateur
 [[-3,-5],[-4,-5],[-5,-4],[-6,-3],[-7,-2],[-8,-2]],
 [[-4,-4],[-5,-4],[-6,-3],[-7,-2],[-8,-1],[-9,-1]],
 [[-5,-3],[-6,-3],[-7,-2],[-8,0],[-9,0],[-10,0]],
 [[-6,0],[-7,0],[-8,0],[-9,0],[-10,0],[-11,0]]
];
const HIT_TABLE_POS = [
 [[-3,-5],[-4,-5],[-5,-4],[-6,-4],[-7,-4],[-8,-3],[-9,-3]],
 [[-4,-4],[-5,-4],[-6,-3],[-7,-3],[-8,-3],[-9,-3],[-10,-2]],
 [[-5,-4],[-6,-3],[-7,-3],[-8,-3],[-9,-2],[-10,-2],[-11,-2]],
 [[-6,-3],[-7,-3],[-8,-2],[-9,-2],[-10,-2],[-11,-2],[-12,-2]],
 [[-7,-2],[-8,-2],[-9,-2],[-10,-2],[-11,-2],[-12,-2],[-14,-1]],
 [[-8,-2],[-9,-2],[-10,-2],[-11,-1],[-12,-1],[-14,-1],[-16,-1]],
 [[-9,-1],[-10,-1],[-11,-1],[-12,0],[-14,0],[-16,0],[-18,0]],
 [[-10,0],[-11,0],[-12,0],[-14,0],[-16,0],[-18,0],['T',0]],
 [[-11,0],[-12,0],[-14,0],[-16,0],[-18,0],['T',0],['T',0]],
 [[-12,0],[-14,0],[-16,0],[-18,0],['T',0],['T',0],['T',0]]
];
function hitColumn(q){if(q<=-11)return 0;if(q<=-9)return 1;if(q<=-7)return 2;if(q<=-5)return 3;if(q<=-3)return 4;if(q<0)return 5;if(q===0)return 0;if(q<=2)return 1;if(q<=4)return 2;if(q<=6)return 3;if(q<=8)return 4;if(q<=10)return 5;return 6}
function hitRow(die){return die===0?9:die-1}
function applyHitValue(current,value){return value==='T'?0:Math.max(0,current-Math.abs(Number(value)||0))}
function formatHit(value){return value==='T'?'tué sur le coup':`${Math.abs(Number(value)||0)} point${Math.abs(Number(value)||0)>1?'s':''}`}
function enemyGroupLabel(f){const count=Math.max(1,Math.floor(Number(f.enemyCount)||1));const name=f.enemyName||state.enemyName||"Ennemi";return count===1?name:`${count} ${name}`}
function isBookEnemy(f,key){return f?.enemyBookKey===key}
function halveHeroLoss(value){if(value==='T')return value;return -Math.floor(Math.abs(Number(value)||0)/2)}

function updateFight(doSave=true){
 let f=state.fight;if(!f)return;
 if(f.combatModifiers&&f.enemyBookKey==="mdt2-p431"&&!f.pending){const m=f.combatModifiers;m.enemyRule=f.round===1?2:(m._hasShield?0:-2);f.q=m.base+m.weapon+m.psychic+m.enemyRule+m.manual-m.enemyHab;}
 const enemyName=enemyGroupLabel(f),heroMax=Math.max(1,+$("endMax").value||25),enemyMax=Math.max(1,+state.enemyEnd||f.enemy||1);
 $("fightEnemyName").textContent=enemyName;$("enemyLabel").textContent=enemyName;$("heroFightEnd").textContent=f.hero;$("enemyFightEnd").textContent=f.enemy;
 $("heroMeter").style.width=Math.max(0,Math.min(100,f.hero/heroMax*100))+"%";$("enemyMeter").style.width=Math.max(0,Math.min(100,f.enemy/enemyMax*100))+"%";
 $("round").textContent=f.round;$("fightQ").textContent=f.q>0?"+"+f.q:f.q;$("quotient").value=f.q;
 if($("fightCalculation")&&f.combatModifiers){const m=f.combatModifiers;$("fightCalculation").textContent=`HAB ${m.base} · Arme ${m.weapon>0?"+":""}${m.weapon} · Puissance psychique ${m.psychic>0?"+":""}${m.psychic} · Règle ennemi ${m.enemyRule>0?"+":""}${m.enemyRule} · Circonstances ${m.manual>0?"+":""}${m.manual} · HAB ennemie −${m.enemyHab}`;}
 $("end").value=f.hero;
 $("fightMessage").textContent=f.hero<=0?"Loup Solitaire a succombé.":f.enemy<=0?"Ennemi vaincu !":f.pending?`Assaut ${f.round} en attente — Ennemi : ${formatHit(f.pendingLossE)} ENDURANCE ; Loup Solitaire : ${formatHit(f.pendingLossLS)} ENDURANCE. Appuie sur « Appliquer les pertes » ci-dessous.`:"Le combat continue. Prépare ton prochain assaut.";
 $("roll").disabled=f.hero<=0||f.enemy<=0||f.pending;$("roll").textContent=f.pending?"Assaut en attente…":"⚔ À L'ATTAQUE !";
 const fleeForbidden=isBookEnemy(f,"mdt2-p320");$("flee").disabled=f.hero<=0||f.enemy<=0||!f.pending||fleeForbidden;
 if(fleeForbidden){$("flee").title="La fuite est interdite par le paragraphe 320.";$("flee").setAttribute("aria-label","Fuite interdite au paragraphe 320");}
 else{$("flee").removeAttribute("title");$("flee").removeAttribute("aria-label");}
 if(f.pending){const panel=$("assaultResult");panel.classList.remove("hidden");panel.hidden=false;panel.style.setProperty("display","block","important");$("assaultResultTitle").textContent=`Résultat de l'assaut · dé ${f.lastDie}`;$("assaultResultText").textContent=`Quotient ${f.q>0?"+":""}${f.q}. ${enemyName} : ${formatHit(f.pendingLossE)} d'ENDURANCE. Loup Solitaire : ${formatHit(f.pendingLossLS)} d'ENDURANCE.`;$("applyLoss").textContent="Appliquer les pertes";$("applyLoss").onclick=()=>finishAssault(false)}else $("assaultResult").classList.add("hidden");
 renderCharacterStats();if(doSave)saveCurrent();
}
function resolveAssault(die){
 const f=state.fight;if(!f||f.pending||f.hero<=0||f.enemy<=0)return;
 if(f.combatModifiers&&f.enemyBookKey==="mdt2-p431"){const m=f.combatModifiers;m.enemyRule=f.round===1?2:(m._hasShield?0:-2);f.q=m.base+m.weapon+m.psychic+m.enemyRule+m.manual-m.enemyHab;}
 const row=hitRow(die),col=hitColumn(f.q),cell=f.q<0?HIT_TABLE_NEG[row][col]:HIT_TABLE_POS[row][col];
 f.pending=true;f.lastDie=die;f.pendingLossE=cell[0];f.pendingLossLS=cell[1];
 // §388 — les pertes d'ENDURANCE de Loup Solitaire sont divisées par deux, arrondies à l'inférieur.
 if(isBookEnemy(f,"mdt2-p388"))f.pendingLossLS=halveHeroLoss(f.pendingLossLS);
 // §435 — les Sentinelles ne perdent aucune ENDURANCE pendant le premier assaut.
 if(isBookEnemy(f,"mdt2-p435")&&f.round===1)f.pendingLossE=0;
 const eText=formatHit(f.pendingLossE),lsText=formatHit(f.pendingLossLS);
 $("assaultResultTitle").textContent=`Dé ${die} · Quotient ${f.q>0?'+'+f.q:f.q}`;
 $("assaultResultText").textContent=`Ennemi : ${eText}. Loup Solitaire : ${lsText}.`;
 $("assaultResult").classList.remove("hidden");updateFight(false);saveCurrent();
}
$("roll").onclick=()=>{if(state.fight?.pending)return;const die=$("dice");die.classList.remove("rolling");void die.offsetWidth;die.classList.add("rolling");playSwordSound();playDiceSound();const result=Math.floor(Math.random()*10);die.textContent="🎲";$("fightMessage").textContent="Loup Solitaire porte son attaque…";setTimeout(()=>{die.textContent=String(result);die.classList.remove("rolling");resolveAssault(result)},680)};
function finishAssault(flee=false){
 const f=state.fight;if(!f||!f.pending)return;
 // Sécurité : la fuite est interdite au §320, même si la fonction est appelée autrement que par le bouton.
 if(flee&&isBookEnemy(f,"mdt2-p320")){alert("La fuite est interdite par le paragraphe 320.");return;}
 if(flee){if(!confirm("La fuite est-elle autorisée par le paragraphe ? L'ennemi ne perdra aucun point pendant cet assaut."))return;f.hero=applyHitValue(f.hero,f.pendingLossLS);$("fightMessage").textContent=f.hero<=0?"Loup Solitaire a succombé.":"Fuite effectuée : seul le résultat de Loup Solitaire est appliqué.";$("assaultResultText").textContent+=" Fuite : l'ennemi ne subit aucune perte.";addEvent("Fuite effectuée",`Contre ${enemyGroupLabel(f)} · assaut ${f.round} · dé ${f.lastDie} · Loup Solitaire perd ${formatHit(f.pendingLossLS)}. L’ennemi ne subit aucune perte.`,"Combat")}
 else{const lossE=f.pendingLossE,lossLS=f.pendingLossLS;f.enemy=applyHitValue(f.enemy,lossE);f.hero=applyHitValue(f.hero,lossLS);const eLoss=lossAmount(lossE),lsLoss=lossAmount(lossLS);if(lsLoss>eLoss)playPainSound();else if(eLoss>lsLoss)playEnemyRageSound();else playClashSound();addEvent(`Assaut ${f.round}`,`Contre ${enemyGroupLabel(f)} · dé ${f.lastDie} · Quotient ${f.q>0?"+":""}${f.q} · Ennemi : −${lossE==='T'?"T (tué sur le coup)":eLoss} ENDURANCE · Loup Solitaire : −${lossLS==='T'?"T (tué sur le coup)":lsLoss} ENDURANCE.`,"Combat")}
 f.pending=false;f.pendingLossE=null;f.pendingLossLS=null;f.round++;updateFight();saveCurrent();
 if(f.hero<=0||f.enemy<=0){if(f.hero<=0&&f.enemy<=0)showCombatOutcome("draw");else if(f.hero<=0)showCombatOutcome("defeat");else showCombatOutcome("victory")}
 else{$("assaultResult").classList.remove("hidden");$("assaultResultTitle").textContent=flee?"Fuite effectuée":"Assaut terminé";$("assaultResultText").textContent=`ENDURANCE restante — Loup Solitaire : ${f.hero} · ${enemyGroupLabel(f)} : ${f.enemy}.`;$("flee").classList.add("hidden");$("applyLoss").textContent="Assaut suivant";$("applyLoss").onclick=()=>{$("assaultResult").classList.add("hidden");$("flee").classList.remove("hidden");$("applyLoss").textContent="Appliquer les pertes";$("applyLoss").onclick=()=>finishAssault(false)}}
}
function lossAmount(v){return v==='T'?Infinity:Math.abs(Number(v)||0)}
function showCombatOutcome(type){
 const victory=type==='victory',draw=type==='draw';
 addEvent(victory?"Victoire au combat":draw?"Combat terminé : les deux combattants sont tombés":"Défaite au combat",`Adversaire : ${state.fight?enemyGroupLabel(state.fight):(state.enemyName||"Ennemi")}. ENDURANCE de Loup Solitaire : ${state.fight?.hero??state.end}.`,"Combat");
 $("outcomeIcon").textContent=victory?'🏆':draw?'⚔️':'💀';$("outcomeTitle").textContent=victory?'Victoire !':draw?'Combat terminé':'Loup Solitaire est vaincu';
 let outcomeMessage=victory?'Ton adversaire est vaincu. Tu peux reprendre ton aventure.':draw?'Les deux combattants sont tombés.':'Ton Endurance est tombée à zéro. Cette aventure s’arrête ici.';
 // §190 — le paragraphe fixe l'orientation selon le nombre d'assauts nécessaires à la victoire.
 if(victory&&isBookEnemy(state.fight,"mdt2-p190")){
  const assaults=Math.max(0,(state.fight?.round||1)-1),destination=assaults<=3?509:287;
  state.fight.nextParagraph=destination;
  outcomeMessage=`Victoire en ${assaults} assaut${assaults>1?"s":""}. Rendez-vous au §${destination}.`;
  addEvent("Suite du paragraphe 190",`Victoire en ${assaults} assaut${assaults>1?"s":""} : rendez-vous au §${destination}.`,"Journal");
 }
 $("outcomeMessage").textContent=outcomeMessage;$("outcomeEndurance").textContent=state.fight?.hero??state.end;$("outcomeContinue").textContent=victory?'Continuer l’aventure':'Fermer le combat';$("combatOutcome").dataset.result=type;$("combatOutcome").classList.remove('hidden');if(victory)playVictorySound();else if(!draw)playDefeatSound();
}
$("outcomeContinue").onclick=()=>{$("combatOutcome").classList.add('hidden');const type=$("combatOutcome").dataset.result;if(type==='victory'||type==='draw'||type==='defeat'){if(state.fight){state.end=state.fight.hero;state.fight=null;}$("fightPanel").classList.add('hidden');$("fightSetup").classList.remove('hidden');$("dice").textContent='🎲';$("assaultResult").classList.add('hidden');saveCurrent();renderCharacterStats();}};
$("applyLoss").onclick=()=>finishAssault(false);$("flee").onclick=()=>finishAssault(true);
$("resetFight").onclick=()=>{if(state.fight&&!confirm("Réinitialiser le combat en cours ? Les résultats de l’assaut en attente ne seront pas appliqués."))return;state.fight=null;$("fightPanel").classList.add("hidden");$("fightSetup").classList.remove("hidden");$("dice").textContent="🎲";$("assaultResult").classList.add("hidden");saveCurrent()};
$("abandonFight").onclick=()=>{if(!confirm("Abandonner ce combat et revenir au choix de l’ennemi ? Si un assaut est en attente, ses pertes ne seront pas appliquées."))return;state.fight=null;$("fightPanel").classList.add("hidden");$("fightSetup").classList.remove("hidden");$("dice").textContent="🎲";$("assaultResult").classList.add("hidden");saveCurrent()};
$("addNote").onclick=()=>{let p=$("paragraph").value,t=$("noteTitle").value,n=$("noteText").value;if(!p&&!t&&!n)return;state.notes.unshift({p,t,n});$("paragraph").value=$("noteTitle").value=$("noteText").value="";renderNotes();addEvent("Note personnelle ajoutée",[p?`Paragraphe ${p}`:"",t,n].filter(Boolean).join(" · "),"Journal")};
