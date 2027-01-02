// Original instrumental scores for the Web Audio player. Keep IDs stable for saved invitations.
// Each row specifies ID, title, lead, tempo, tonic (MIDI), harmony, call and response.
// Numbers in the melody are scale steps. A space separates bars, a dot holds the note.
window.weddingPlayer = (() => {
  const styles = {
    piano: ["Piano", "Piano"],
    guitar: ["Guitar mộc", "Acoustic guitar"],
    bells: ["Hộp nhạc", "Music box"],
    strings: ["Dàn dây", "Strings"],
    waltz: ["Điệu valse", "Waltz"]
  };
  const scores = [
    ["piano","Thư gửi ngày mai","piano",76,60,"15643251","8.56 3.43 1.35 4.25","35.8 6764 2532 1..."],
    ["box","Chiếc hộp mùa xuân","bells",94,62,"14516351","357. 86.4 257. 8.53","68.9 7573 24.7 8..."],
    ["acoustic","Nắng hôn vai","guitar",87,62,"12651451","1358 256. 3865 27.5","3.58 64.8 7927 8..."],
    ["hn04","Đi qua tháng năm","strings",68,58,"16415341","5..3 168. 6.54 3..5","2.57 53.2 4.62 3..."],
    ["hn05","Điệu nhảy đầu tiên","waltz",108,60,"14253651","35. 684 2.6 57.","7.5 683 475 8.."],
    ["hn06","Một đời có nhau","piano",70,57,"64151251","6..3 4.68 5.31 2...","3.58 9.64 572. 1..."],
    ["hn07","Phố nhỏ đón dâu","guitar",102,60,"14513651","3.12 4648 75.2 31.5","753. 68.3 2.57 8..."],
    ["hn08","Sao đêm trên tóc","bells",72,59,"16342511","85.3 6.8. 7.53 4.68","9296 7.52 35.2 1..."],
    ["hn09","Cánh cửa lễ đường","strings",78,61,"41256351","4.68 5..3 6.42 5...","8.63 7.53 9..7 8..."],
    ["hn10","Hẹn nhau ở Paris","waltz",116,58,"15642511","58. 797 6.3 468","642 572 3.2 1.."],
    ["hn11","Ngày em mặc váy cưới","piano",82,62,"14251641","1.35 6.46 29.6 7..5","3.58 6831 4.62 3..."],
    ["hn12","Sau cơn mưa","guitar",80,57,"62511451","3.68 649. 5.27 8..5","5351 464. 2.57 8..."],
    ["hn13","Lời chúc bé xinh","bells",106,63,"15413251","3585 7.25 684. 531.","37.5 69.4 7579 8..."],
    ["hn14","Mùa hoa trắng","strings",64,60,"16452351","8..5 3..6 4.86 7...","9..6 7.53 2.57 8..."],
    ["hn15","Đèn vàng sân vườn","waltz",99,62,"41526351","4.6 583 7.5 642","683 537 9.7 8.."],
    ["hn16","Khoảnh khắc nói yêu","piano",74,59,"12653451","5.32 4.29 8.63 7.52","3.57 8..6 9.75 8..."],
    ["hn17","Về chung một nhà","guitar",97,63,"16254151","135. 6863 49.6 75.2","4.68 5313 275. 1..."],
    ["hn18","Lá thư màu hồng","bells",84,60,"41561451","68.4 58.3 75.9 8.63","1.53 4.86 7975 8..."],
    ["hn19","Lời thề bên biển","strings",72,56,"15634151","1..3 5.72 3..6 7..5","8.64 5..3 2..7 8..."],
    ["hn20","Gót hồng trên thềm","waltz",126,59,"14362511","3.5 486 757 638","2.4 527 853 1.."],
    ["hn21","Sáng nay trời dịu","piano",89,61,"41513651","4.86 531. 2579 8..3","5.37 8.63 24.5 3..."],
    ["hn22","Điều giản dị","guitar",73,59,"13461521","53.1 35.7 6.48 63.1","3.58 75.2 42.6 5..."],
    ["hn23","Hoa cài áo","bells",99,57,"15634151","58.5 2597 6.83 7.53","864. 358. 7257 8..."],
    ["hn24","Một trời tinh tú","strings",83,62,"61452351","6.83 5.31 4..6 7..2","9.64 3.57 2.79 8..."],
    ["hn25","Hồ gương tháng mười","waltz",90,56,"62451351","6.. 429 8.6 752","3.5 737 5.2 1.."],
    ["hn26","Tay trong tay","piano",67,58,"15263451","3.51 2.75 6..4 3.68","757. 864. 5.27 8..."],
    ["hn27","Đường về có em","guitar",109,61,"14651251","1.53 6484 3.86 752.","535. 62.4 5.72 1..."],
    ["hn28","Vườn cổ tích","bells",76,61,"14253651","8.35 468. 9.26 7.52","5357 686. 97.5 8..."],
    ["hn29","Trọn vẹn mỗi ngày","strings",70,59,"41652511","6..8 5..1 3.68 7..5","4..6 2..7 8.53 1..."],
    ["hn30","Tà váy bên sông","waltz",111,64,"16342511","135 6.8 757 684","2.9 725 3.5 8.."],
    ["hn31","Tháng tư dịu dàng","piano",79,63,"62513451","386. 2.46 579. 8.53","7.35 4.86 7..5 8..."],
    ["hn32","Lời hẹn dưới hiên","guitar",85,56,"61451351","6.38 51.3 46.8 7.25","1.35 37.5 2.57 8..."],
    ["hn33","Sớm mai lung linh","bells",111,58,"12451351","1353 46.9 868. 75.2","531. 7573 2.75 8..."],
    ["hn34","Bước đến bên anh","strings",76,63,"14563251","3.58 6..4 2.57 8..6","5.73 4..2 5.79 8..."],
    ["hn35","Phòng khiêu vũ","waltz",120,61,"12564151","583 624 5.7 8.6","468 535 7.9 8.."],
    ["hn36","Sau lời đồng ý","piano",85,56,"13462511","531. 375. 4.86 3..1","2.49 7.25 8.53 1..."],
    ["hn37","Cát trắng chiều hè","guitar",94,58,"41516251","4.64 53.8 792. 83.5","63.1 2464 57.9 8..."],
    ["hn38","Trăng treo ngoài cửa","bells",80,62,"62514151","68.3 42.6 5.79 85.3","4684 35.8 9.75 8..."],
    ["hn39","Giây phút trao nhẫn","strings",66,57,"12543651","1..5 6.42 7.59 8..6","3..7 8.63 5.72 1..."],
    ["hn40","Dạ tiệc hoa hồng","waltz",103,57,"14653251","1.3 464 683 579","7.5 642 7.2 1.."],
    ["hn41","Nơi mình bắt đầu","piano",72,64,"41632511","6.48 535. 3.68 7..3","426. 9.75 83.2 1..."],
    ["hn42","Chuyến tàu bình minh","guitar",104,64,"15362451","351. 2.79 735. 6831","46.2 86.4 52.7 8..."],
    ["hn43","Tơ hồng","bells",90,56,"14362511","53.8 6.84 753. 8.36","94.6 7.25 35.8 8..."],
    ["hn44","Rạng đông bên người","strings",81,64,"15364151","5..8 7..2 3.57 6.38","4.68 5.31 2..7 8..."],
    ["hn45","Nụ hôn giữa mùa thu","waltz",96,63,"61453251","3.6 851 4.8 759","535 6.4 2.5 8.."],
    ["hn46","Những ngày bình yên","piano",65,60,"16432511","1..5 6..3 486. 7.53","2..4 5.79 8.35 8..."],
    ["hn47","Nắng bên khung cửa","guitar",91,62,"12453651","8.51 269. 648. 7.52","357. 836. 25.7 8..."],
    ["hn48","Hạt ngọc trên tay","bells",102,59,"16254351","3.58 68.3 4269 7.52","4.86 75.3 2579 8..."],
    ["hn49","Chung một bầu trời","strings",74,60,"64153251","3..8 6..4 5.31 2.57","7..3 6.49 7..5 8..."],
    ["hn50","Valse cuối đêm","waltz",86,60,"13642511","8.3 5.7 686 4..","2.6 579 853 1.."]
  ];
  const library = scores.map(([id,title,style,bpm,key,chords,a,b])=>({
    id,title,style,bpm,key,chords,melody:(a+" "+b).split(" "), beats:style==="waltz"?3:4
  }));
  const scale=[0,2,4,5,7,9,11];
  const timbres={
    piano:[1,.32,.15,.08,.03,.022,.015],
    guitar:[1,.51,.12,.055,.087,.013],
    bells:[1,.063,.19,.014,.045,.02,.006,.011],
    strings:[1,.4,.29,.18,.12,.085,.055,.028,.018],
    bass:[1,.16,.045],
    waltz:[1,.15,.094,.023,.03]
  };
  let ctx, bus, timer, waves;
  function init(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    if(!ctx){
      ctx=new AC();
      waves={};
      for(const [key,parts] of Object.entries(timbres)){
        waves[key]=ctx.createPeriodicWave(new Float32Array(parts.length+1),new Float32Array([0,...parts]));
      }
    }
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    return true;
  }
  function stop(){
    clearInterval(timer);
    if(!bus)return;
    const old=bus;
    bus=null;
    old.gain.setTargetAtTime(0,ctx.currentTime,.025);
    setTimeout(()=>old.disconnect(),220);
  }
  // Build each phrase from the score. In the middle eight the accompaniment
  // takes the lead before the main theme returns with a wider voicing.
  function phrase(song,bar){
    const {key,beats,style,chords,melody}=song;
    const i=bar%8, section=Math.floor(bar/8)%4;
    const degree=Number(chords[i])-1;
    const pitch=n=>key+scale[(n%7+7)%7]+12*Math.floor(n/7);
    const events=[];
    function note(voice,n,when,len,level,octave=0){
      events.push({voice,midi:pitch(n)+octave*12,when,len,level});
    }
    const waltz=beats===3, guitar=style==="guitar", strings=style==="strings";
    const backing=style==="bells"?"waltz":guitar?"guitar":"piano";
    const line=melody[i];
    const lift=section===1||section===3;
    const swing=guitar ? 0.075 : waltz ? 0.035 : 0;
    note("bass",degree,0,beats*.85,.068,-2);
    if(waltz){
      for(const beat of [1,2]){
        note("piano",degree+2,beat,.87,.032,-1);
        note("piano",degree+4,beat+.035,.88,.028,-1);
      }
    }else{
      const pattern=guitar?[0,4,7,2,4,9,7,4]:strings?[0,4,2,7,4,7,9,4]:
        style==="bells"?[0,2,4,7,2,4,7,9]:[0,4,7,9,4,7,2,4];
      for(let j=0;j<8;j++){
        if(!lift&&j%2&&!guitar)continue;
        const when=j/2+(j%2?swing:0);
        note(backing,degree+pattern[j],when,1.5,j%2 ? 0.021 : .035,-1);
      }
    }
    if(lift||strings){
      note("strings",degree+2,.04,beats,.025,-1);
      note("strings",degree+4,.09,beats,.018,-1);
    }
    if(section===2&&i<6){
      const answer=i%2?[4,2,0]:[2,4,7];
      answer.forEach((n,j)=>note(strings?"piano":style,degree+n,j*beats/3,beats/2,.081));
    }else{
      for(let k=0;k<beats;k++){
        if(line[k]===".")continue;
        let length=1;
        while(line[k+length]===".")length++;
        const n=Number(line[k])-1;
        const when=k+(k%2?swing:0);
        note(style,n,when,length*(strings ? 0.99 : 1.28),k===0 ? 0.103 : .088,style==="bells"?1 : 0);
        if(section===3&&k===0)note("bells",n,when+.05,1.7,.022,1);
        if(lift&&length===1&&k<beats-1&&line[k+1]!=="."&&Math.abs(n-Number(line[k+1])+1)===2){
          note(style,(n+Number(line[k+1])-1)/2,k+.52,.59,.046,style==="bells"?1:0);
        }
      }
    }
    return events.sort((a,b)=>a.when-b.when);
  }
  function sound(event,at,beat){
    const {voice,midi,len,level}=event;
    const osc=ctx.createOscillator(), volume=ctx.createGain();
    const bowed=voice==="strings";
    const attack=bowed ? 0.13 : voice==="guitar" ? 0.008 : .016;
    const duration=len*beat;
    osc.setPeriodicWave(waves[voice]);
    osc.frequency.value=440*Math.pow(2,(midi-69)/12);
    const env=volume.gain;
    env.setValueAtTime(.00001,at);
    env.linearRampToValueAtTime(level,at+attack);
    env.exponentialRampToValueAtTime(level*(bowed ? 0.75 : voice==="bells" ? 0.19 : .12),at+duration);
    const end=at+duration+(voice==="bells"?1.05 : bowed ? 0.4 : .29);
    env.exponentialRampToValueAtTime(.00001,end);
    osc.connect(volume);
    volume.connect(bus);
    osc.start(at);
    osc.stop(end);
  }
  function start(id){
    stop();
    const song=library.find(s=>s.id===id);
    if(!song||!init())return false;
    bus=ctx.createGain();
    bus.gain.value=.93;
    bus.connect(ctx.destination);
    const beat=60/song.bpm;
    let bar=0,origin=ctx.currentTime+.04,nextPulse=origin,events=phrase(song,0);
    // Use the audio clock, with a short look-ahead to avoid jitter on mobile.
    function advance(){
      const now=ctx.currentTime;
      if(now>origin+song.beats*beat+.5){
        origin=nextPulse=now+.04;
        events=phrase(song,bar);
      }
      if(now>=nextPulse-.02){
        document.dispatchEvent(new Event("albumbeat"));
        nextPulse+=beat*(1+Math.max(0,Math.floor((now-nextPulse)/beat)));
      }
      while(events.length&&origin+events[0].when*beat<now+.32){
        const e=events.shift(), at=origin+e.when*beat;
        if(at>=now-.06)sound(e,Math.max(now,at),beat);
        if(!events.length){
          bar=(bar+1)%32;
          origin+=song.beats*beat;
          events=phrase(song,bar);
        }
      }
    }
    advance();
    timer=setInterval(advance,95);
    return true;
  }
  return {library,styles,start,stop};
})();
