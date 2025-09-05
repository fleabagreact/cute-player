(() => {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    // 🎵 Playlist fixa
    const songs = [
      { title: 'Homemade Dynamite', artist: 'Lorde', src: 'audio/lorde-homemade-dynamite.mp3', cover: 'img/lorde.jpg', coverAlt: 'Homemade Dynamite da Lorde' },
      { title: 'Pétala', artist: 'Djavan', src: 'audio/djavan-petala.mp3', cover: 'img/djavan.jpg', coverAlt: 'Pétala do Djavan' },
      { title: 'Security Question', artist: 'Quinnie', src: 'audio/quinnie-security-question.mp3', cover: 'img/quinnie.jpg', coverAlt: 'Security Question da Quinnie' },
      { title: 'Can We Talk About Isaac?', artist: 'Rachel Chinouriri', src: 'audio/rachel-can-we-talk-about-isaac.mp3', cover: 'img/rachel.jpg', coverAlt: 'Can We Talk About Isaac? da Rachel Chinouriri' },
      { title: 'Risk', artist: 'Gracie Abrams', src: 'audio/gracie-risk.mp3', cover: 'img/gracie.jpg', coverAlt: 'Risk da Gracie Abrams' },
      { title: 'Caso Sério', artist: 'Rita Lee', src: 'audio/rita-caso-serio.mp3', cover: 'img/rita.jpg', coverAlt: 'Caso Sério da Rita Lee' }
    ];

    // 🔗 Referências do DOM
    const playlistEl = document.getElementById('playlist');
    const audio = document.getElementById('audio');
    const playPauseBtn = document.getElementById('play-pause');
    const playIcon = document.getElementById('play-icon');
    const pauseIcon = document.getElementById('pause-icon');
    const prevBtn = document.getElementById('prev');
    const nextBtn = document.getElementById('next');
    const shuffleBtn = document.getElementById('shuffle');
    const repeatBtn = document.getElementById('repeat');
    const muteBtn = document.getElementById('mute');
    const volumeSlider = document.getElementById('volume');
    const volumeIcon = document.getElementById('volume-icon');
    const progressContainer = document.getElementById('progress-container');
    const progressBar = document.getElementById('progress');
    const timeLabel = document.getElementById('time-label');
    const modalOverlay = document.getElementById('modal-overlay');
    const modalCloseBtn = document.getElementById('modal-close');
    const modalCover = document.getElementById('modal-cover');
    const modalTitle = document.getElementById('modal-title');
    const modalArtist = document.getElementById('modal-artist');
    const nowTitle = document.getElementById('now-title');
    const nowArtist = document.getElementById('now-artist');
    const nowThumb = document.getElementById('now-thumb');

    // 📀 Estado do player
    let currentIndex = 0;
    let isPlaying = false;
    let isShuffle = false;
    let repeatMode = 'none'; // none | one | all
    let shuffleOrder = [];
    let shufflePointer = 0;

    // 🎨 Visualizer
    const canvas = document.getElementById('visualizer');
    const cctx = canvas.getContext('2d');
    let ctx;
    let analyser;
    let dataArray;
    let bufferLength;
    let animationId;

    function initAudioCtx() {
      if (!ctx) {
        ctx = new AudioContext();
        const src = ctx.createMediaElementSource(audio);
        analyser = ctx.createAnalyser();
        src.connect(analyser);
        analyser.connect(ctx.destination);

        analyser.fftSize = 256;
        bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);
      }
    }

    function draw() {
      animationId = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      cctx.clearRect(0, 0, canvas.width, canvas.height);

      let barWidth = (canvas.width / bufferLength) * 2.5;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        let barHeight = dataArray[i];
        cctx.fillStyle = "#ff7eb9";
        cctx.fillRect(x, canvas.height - barHeight / 2, barWidth, barHeight / 2);
        x += barWidth + 1;
      }
    }

    // 📝 Criar UI da playlist
    function createPlaylistUI() {
      playlistEl.innerHTML = '';
      songs.forEach((song, i) => {
        const li = document.createElement('li');
        li.classList.add('playlist-item');
        li.dataset.index = i;
        li.tabIndex = 0;

        const img = document.createElement('img');
        img.src = song.cover;
        img.alt = song.coverAlt;
        img.className = 'thumb';
        li.appendChild(img);

        const details = document.createElement('div');
        details.className = 'details';
        details.innerHTML = `<div class="title">${song.title}</div><div class="artist">${song.artist}</div>`;
        li.appendChild(details);

        li.addEventListener('click', () => {
          openModal(i);
          loadSong(i);
          playSong();
        });
        li.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openModal(i);
            loadSong(i);
            playSong();
          }
        });

        playlistEl.appendChild(li);
      });
    }

    // 📑 Atualizar informações no topo
    function updateNowPlaying(song) {
      nowTitle.textContent = song.title;
      nowArtist.textContent = song.artist;
      nowThumb.src = song.cover;
      nowThumb.alt = song.coverAlt;
    }

    // 🎶 Carregar música
    function loadSong(index) {
      currentIndex = index;
      const song = songs[index];
      audio.src = song.src;
      updateNowPlaying(song);
      updateActiveSong();

      cancelAnimationFrame(animationId);
      cctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    // ▶️ Play / ⏸️ Pause
    function playSong() {
      initAudioCtx();
      audio.play();
      ctx.resume();
      isPlaying = true;
      playIcon.style.display = 'none';
      pauseIcon.style.display = 'block';
      draw();
    }
    function pauseSong() {
      audio.pause();
      isPlaying = false;
      playIcon.style.display = 'block';
      pauseIcon.style.display = 'none';
      cancelAnimationFrame(animationId);
    }

    // ⏮️ / ⏭️
    function prevSong() {
      if (isShuffle) {
        shufflePointer = (shufflePointer - 1 + shuffleOrder.length) % shuffleOrder.length;
        loadSong(shuffleOrder[shufflePointer]);
      } else {
        currentIndex = (currentIndex - 1 + songs.length) % songs.length;
        loadSong(currentIndex);
      }
      playSong();
    }
    function nextSong() {
      if (isShuffle) {
        shufflePointer = (shufflePointer + 1) % shuffleOrder.length;
        loadSong(shuffleOrder[shufflePointer]);
      } else {
        currentIndex = (currentIndex + 1) % songs.length;
        loadSong(currentIndex);
      }
      playSong();
    }

    // 🔀 Shuffle
    function toggleShuffle() {
      isShuffle = !isShuffle;
      shuffleBtn.classList.toggle('active', isShuffle);
      if (isShuffle) {
        shuffleOrder = [...Array(songs.length).keys()].sort(() => Math.random() - 0.5);
        shufflePointer = shuffleOrder.indexOf(currentIndex);
      }
    }

    // 🔁 Repeat
    function toggleRepeat() {
      if (repeatMode === 'none') {
        repeatMode = 'one';
        repeatBtn.classList.add('active');
      } else if (repeatMode === 'one') {
        repeatMode = 'all';
        repeatBtn.classList.remove('active');
        repeatBtn.classList.add('active-all');
      } else {
        repeatMode = 'none';
        repeatBtn.classList.remove('active');
        repeatBtn.classList.remove('active-all');
      }
    }

    // 🔊 Ícones de volume dinâmicos
    const volumeIcons = {
      mute: `<svg fill="white" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M13 2h-2v2H9v2H7v2H3v8h4v2h2v2h2v2h2V2zM9 18v-2H7v-2H5v-4h2V8h2V6h2v12H9zm10-6.777h-2v-2h-2v2h2v2h-2v2h2v-2h2v2h2v-2h-2v-2zm0 0h2v-2h-2v2z"/></svg>`,
      low: `<svg fill="white" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M15 2h-2v2h-2v2H9v2H5v8h4v2h2v2h2v2h2V2zm-4 16v-2H9v-2H7v-4h2V8h2V6h2v12h-2zm6-8h2v4h-2v-4z"/></svg>`,
      mid: `<svg fill="white" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M11 2h2v20h-2v-2H9v-2h2V6H9V4h2V2zM7 8V6h2v2H7zm0 8H3V8h4v2H5v4h2v2zm0 0v2h2v-2H7zm10-6h2v4h-2v-4zm2-2h2v8h-2V8zm0 8v2h-4v-2h4zm0-10v2h-4V6h4z"/></svg>`,
      high: `<svg fill="white" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M11 2H9v2H7v2H5v2H1v8h4v2h2v2h2v2h2V2zM7 18v-2H5v-2H3v-4h2V8h2V6h2v12H7zm6-8h2v4h-2v-4zm8-6h-2V2h-6v2h6v2h2v12h-2v2h-6v2h6v-2h2v-2h2V6h-2V4zm-2 4h-2V6h-4v2h4v8h-4v2h4v-2h2V8z"/></svg>`
    };

    // Atualiza o ícone do volume de acordo com o nível ou mudo
    function updateVolumeIcon() {
      if(audio.muted || audio.volume === 0) volumeIcon.innerHTML = volumeIcons.mute;
      else if(audio.volume < 0.4) volumeIcon.innerHTML = volumeIcons.low;
      else if(audio.volume < 0.7) volumeIcon.innerHTML = volumeIcons.mid;
      else volumeIcon.innerHTML = volumeIcons.high;
    }

    // 🔊 Slider de volume
    volumeSlider.addEventListener('input', e => {
      audio.volume = e.target.value;
      audio.muted = false;
      updateVolumeIcon();
    });

    // 🔇 Botão mute
    muteBtn.addEventListener('click', () => {
      audio.muted = !audio.muted;
      updateVolumeIcon();
    });

    // Inicializa ícone na carga da página
    updateVolumeIcon();

    // 📊 Barra de progresso
    audio.addEventListener('timeupdate', updateProgress);
    progressContainer.addEventListener('click', setProgress);

    function updateProgress() {
      const { currentTime, duration } = audio;
      if (!duration) return;
      const percent = (currentTime / duration) * 100;
      progressBar.style.width = `${percent}%`;
      timeLabel.textContent = `${formatTime(currentTime)} / ${formatTime(duration)}`;
    }
    function setProgress(e) {
      const width = progressContainer.clientWidth;
      const clickX = e.offsetX;
      audio.currentTime = (clickX / width) * audio.duration;
    }

    // ⏱️ Formatador de tempo
    function formatTime(seconds) {
      const m = Math.floor(seconds / 60) || 0;
      const s = Math.floor(seconds % 60) || 0;
      return `${m.toString().padStart(2,"0")}:${s.toString().padStart(2,"0")}`;
    }

    // 💿 Atualizar destaque da música tocando
    function updateActiveSong() {
      document.querySelectorAll('.playlist-item').forEach(el => el.classList.remove('playing'));
      const currentEl = playlistEl.querySelector(`[data-index="${currentIndex}"]`);
      if (currentEl) currentEl.classList.add('playing');
    }

    // 📑 Modal
    function openModal(index) {
      modalOverlay.classList.add('active');
      modalCover.src = songs[index].cover;
      modalTitle.textContent = songs[index].title;
      modalArtist.textContent = songs[index].artist;
    }
    function closeModal() {
      modalOverlay.classList.remove('active');
    }
    modalCloseBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', e => {
      if (e.target === modalOverlay) closeModal();
    });

    // ⏭️ Auto-play próximo quando termina
    audio.addEventListener('ended', () => {
      if (repeatMode === 'one') {
        loadSong(currentIndex);
        playSong();
      } else if (isShuffle) {
        shufflePointer = (shufflePointer + 1) % shuffleOrder.length;
        loadSong(shuffleOrder[shufflePointer]);
        playSong();
      } else if (repeatMode === 'all' || currentIndex < songs.length - 1) {
        nextSong();
      } else {
        pauseSong();
      }
    });

    // 🖱️ Botões principais
    playPauseBtn.addEventListener('click', () => (isPlaying ? pauseSong() : playSong()));
    prevBtn.addEventListener('click', prevSong);
    nextBtn.addEventListener('click', nextSong);
    shuffleBtn.addEventListener('click', toggleShuffle);
    repeatBtn.addEventListener('click', toggleRepeat);

    // 🔄 Inicializar
    createPlaylistUI();
    loadSong(currentIndex);
  });

})();
