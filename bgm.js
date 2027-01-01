/* Local-only audio selection. No copyrighted recordings are packaged, fetched or uploaded. */
(()=>{
  const byId=(id)=>document.getElementById(id);
  const audio=byId('bgmAudio');
  const fileInput=byId('bgmFile');
  const dialog=byId('bgmDialog');
  const status=byId('bgmStatus');
  const playBtn=byId('bgmPlay');
  const pauseBtn=byId('bgmPause');
  const clearBtn=byId('bgmClear');
  const volume=byId('bgmVolume');
  let fileURL=null;
  let selectedName='';
  let wasPlaying=false;
  const safeVolume=(()=>{try{const n=Number(localStorage.getItem('neo_life_3000_bgm_volume'));return Number.isFinite(n)&&n>=0&&n<=1?n:.45}catch{return .45}})();
  volume.value=String(Math.round(safeVolume*100));
  audio.volume=safeVolume;
  audio.loop=true;
  byId('bgmVolumeValue').textContent=volume.value+'%';
  const sync=()=>{
    const hasFile=!!audio.src;
    playBtn.disabled=!hasFile;
    pauseBtn.disabled=!hasFile || audio.paused;
    clearBtn.disabled=!hasFile;
    byId('bgmBtn').setAttribute('aria-label',hasFile&&!audio.paused?'BGM再生中・設定を開く':'BGMを設定');
    byId('bgmBtn').textContent=hasFile&&!audio.paused?'♫':'♪';
    if(!hasFile) status.textContent='音源はまだ選ばれていません';
    else status.textContent=(audio.paused?'停止中：':'再生中：')+selectedName;
  };
  const open=()=>{dialog.classList.remove('hidden');sync()};
  const close=()=>dialog.classList.add('hidden');
  byId('bgmBtn').addEventListener('click',open);
  byId('introBgmBtn').addEventListener('click',open);
  byId('bgmBackdrop').addEventListener('click',close);
  byId('bgmClose').addEventListener('click',close);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.classList.contains('hidden')){e.stopPropagation();close()}},true);
  byId('bgmChoose').addEventListener('click',()=>fileInput.click());
  const play=async()=>{
    if(!audio.src)return;
    try{await audio.play()}catch(e){status.textContent='再生できませんでした。再生ボタンをもう一度押すか、対応する音源を選んでください。'}
    sync();
  };
  fileInput.addEventListener('change',()=>{
    const file=fileInput.files?.[0];
    if(!file)return;
    if(!(file.type.startsWith('audio/')||/\.(mp3|m4a|aac|wav|ogg)$/i.test(file.name))){status.textContent='音楽ファイル（MP3/M4A/WAVなど）を選んでください';return}
    audio.pause();
    if(fileURL) URL.revokeObjectURL(fileURL);
    fileURL=URL.createObjectURL(file);
    selectedName=file.name;
    audio.src=fileURL;
    audio.load();
    sync();
    void play();
  });
  playBtn.addEventListener('click',()=>void play());
  pauseBtn.addEventListener('click',()=>{audio.pause();sync()});
  clearBtn.addEventListener('click',()=>{
    audio.pause();audio.removeAttribute('src');audio.load();
    if(fileURL){URL.revokeObjectURL(fileURL);fileURL=null}
    fileInput.value='';selectedName='';sync();
  });
  audio.addEventListener('play',sync);
  audio.addEventListener('pause',sync);
  audio.addEventListener('error',()=>{status.textContent='この音源を読み込めませんでした。MP3など別の形式を試してください。'});
  volume.addEventListener('input',()=>{
    audio.volume=Number(volume.value)/100;
    byId('bgmVolumeValue').textContent=volume.value+'%';
    try{localStorage.setItem('neo_life_3000_bgm_volume',String(audio.volume))}catch{}
  });
  sync();
})();
