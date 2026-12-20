// Préférences sonores et ambiance YouTube
const soundPrefs = JSON.parse(localStorage.getItem("loneWolfSoundPrefs") || '{"music":false,"sfx":true}');
let audioContext = null;
function persistSoundPrefs(){localStorage.setItem("loneWolfSoundPrefs",JSON.stringify(soundPrefs))}
function getAudioContext(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;if(!audioContext)audioContext=new AC();if(audioContext.state==="suspended")audioContext.resume();return audioContext}
function tone(freq,duration=0.08,wave="sine",volume=0.045,delay=0){
 if(!soundPrefs.sfx)return;const ctx=getAudioContext();if(!ctx)return;
 const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=wave;osc.frequency.setValueAtTime(freq,ctx.currentTime+delay);
 gain.gain.setValueAtTime(0.0001,ctx.currentTime+delay);gain.gain.exponentialRampToValueAtTime(volume,ctx.currentTime+delay+0.012);gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+delay+duration);
 osc.connect(gain);gain.connect(ctx.destination);osc.start(ctx.currentTime+delay);osc.stop(ctx.currentTime+delay+duration+0.02);
}
function playClickSound(){tone(640,.045,"triangle",.025)}
function playCombatSound(){tone(110,.16,"triangle",.06);tone(165,.22,"sawtooth",.035,.10)}
function playSwordSound(){if(!soundPrefs.sfx)return;tone(920,.07,"sawtooth",.035);tone(560,.13,"triangle",.05,.055);tone(230,.18,"square",.025,.12)}
function playDiceSound(){if(!soundPrefs.sfx)return;for(let i=0;i<5;i++){tone(180+Math.random()*180,.045,"square",.018,i*.075)}tone(520,.10,"triangle",.035,.42)}
function playPainSound(){if(!soundPrefs.sfx)return;tone(150,.22,"sawtooth",.055);tone(95,.34,"triangle",.05,.16);tone(70,.28,"sine",.04,.34)}
function playEnemyRageSound(){if(!soundPrefs.sfx)return;tone(85,.24,"sawtooth",.06);tone(125,.18,"square",.035,.12);tone(65,.32,"sawtooth",.05,.28)}
function playClashSound(){if(!soundPrefs.sfx)return;tone(780,.045,"square",.025);tone(420,.12,"triangle",.035,.04)}
function playVictorySound(){if(!soundPrefs.sfx)return;[392,494,587,784].forEach((n,i)=>tone(n,.22,"triangle",.045,i*.13))}
function playDefeatSound(){if(!soundPrefs.sfx)return;[220,185,147,110].forEach((n,i)=>tone(n,.28,"sawtooth",.045,i*.16))}
function setMusicEnabled(on){
 soundPrefs.music=!!on;persistSoundPrefs();$("musicToggle").checked=soundPrefs.music;
 $("musicContainer").classList.toggle("hidden",!soundPrefs.music);
 const frame=$("musicFrame");
 if(soundPrefs.music){if(!frame.src)frame.src="https://www.youtube-nocookie.com/embed/0wIC1_wG7_o?autoplay=0&controls=1&rel=0";}
 else {frame.removeAttribute("src");}
}
function openSettings(){$("settingsOverlay").classList.remove("hidden");$("sfxToggle").checked=!!soundPrefs.sfx;$("musicToggle").checked=!!soundPrefs.music;$("musicContainer").classList.toggle("hidden",!soundPrefs.music);if(soundPrefs.music&& !$("musicFrame").src)$("musicFrame").src="https://www.youtube-nocookie.com/embed/0wIC1_wG7_o?autoplay=0&controls=1&rel=0"}
$("openSettings").onclick=()=>{playClickSound();openSettings()};
$("closeSettings").onclick=$("closeSettingsBottom").onclick=()=>{$("settingsOverlay").classList.add("hidden");playClickSound()};
$("settingsOverlay").addEventListener("click",e=>{if(e.target===$("settingsOverlay"))$("settingsOverlay").classList.add("hidden")});
$("musicToggle").onchange=e=>{setMusicEnabled(e.target.checked);if(e.target.checked)playClickSound()};
$("sfxToggle").onchange=e=>{soundPrefs.sfx=e.target.checked;persistSoundPrefs();if(soundPrefs.sfx)playClickSound()};
document.addEventListener("click",e=>{const b=e.target.closest("button");if(b&&!["openSettings","closeSettings","closeSettingsBottom"].includes(b.id)&&!b.classList.contains("no-sfx"))playClickSound()});
