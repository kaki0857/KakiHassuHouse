/* ==============================
   蘇柿小屋 script.js
   座標基準：1774 x 887（背景圖大小）
============================== */

"use strict";

/* ==============================
   設定區（想微調位置、大小、秒數，改這裡的數字）
============================== */

const IMG = "images/";
const AUD = "audio/";

const STAGE_W = 1774;
const STAGE_H = 887;

// 小屋互動物件：x、y = 圖片「底部中間」的位置，w = 顯示寬高（正方形）
const ROOM_OBJECTS = [
    { id: "giftBox",       x: 140,  y: 764, w: 265, action: () => openGift()  },
    { id: "rocket",        x: 324,  y: 447, w: 220, action: () => openMV()    },
    { id: "chocolateCake", x: 889,  y: 604, w: 310, action: () => openCake()  },
    { id: "albumButton",   x: 1650, y: 744, w: 265, action: () => openAlbum() },
    { id: "catTeaser",     x: 1580, y: 430, w: 210, action: () => openPetRoom() }
];

// 小屋寵物：x、y = 底部中間；speechW = 對話框寬度；speechGap = 對話框離寵物圖片頂端的距離（正數往上、負數往下）
const ROOM_PETS = [
    { id: "mouPet", speechId: "mouSpeech", key: "mou", x: 460,  y: 815, w: 350, speechW: 260, speechGap: -55 },
    { id: "shiPet", speechId: "shiSpeech", key: "shi", x: 1335, y: 812, w: 350, speechW: 240, speechGap: -55 }
];

// 寵物小屋的 5 隻寵物（順序 = 左右鍵切換順序）
// ball = 圓球圖檔前綴，human = 人形圖檔前綴，name = 頭上顯示的名字
const PET_ROOM_PETS = [
    { ball: "mou",        human: "mou-human",        name: "回眸嫣然笑" },
    { ball: "shi",        human: "shi-human",        name: "關你什麼柿" },
    { ball: "mou-pink",   human: "mou-pink-human",   name: "回眸莞爾笑" },
    { ball: "shi-gold",   human: "shi-gold-human",   name: "關他什麼柿" },
    { ball: "mou-purple", human: "mou-purple-human", name: "回眸梨花淚" }
];
const HUMAN_DURATION = 60000;   // 變成人形後，幾毫秒自動變回圓球（60000 = 1 分鐘）
const TRANSFORM_SWAP_MS = 230;  // 變身動作開始後，幾毫秒換圖（閃光最亮的瞬間）
const TRANSFORM_BURST_Y = 540;  // 變身時閃亮亮爆開的中心 Y（X 固定在畫面中間）

const SPEECH_DURATION = 1800;   // 笑臉與對話框顯示時間（毫秒）
const HOVER_SCALE_NOTE = "放大倍率在 style.css 的 .roomObject:hover";

// 寵物小屋餵食節奏（毫秒）
const FEED = { drop: 900, bite1: 1300, bite2: 2500, vanish: 3700 };

// 大蛋糕展示：每個階段停留時間（毫秒），最後一個是「消失」
const EAT_STEPS = [
    { img: "cake-whole.png",  ms: 1400 },
    { img: "cake-bite-1.png", ms: 1200 },
    { img: "cake-bite-2.png", ms: 1200 },
    { img: null,              ms: 800  }
];

// 點大蛋糕會隨機跳出的祝福語（想改字直接改這裡，句數不限）
const WISHES = [
    "老婆，生日快樂~",
    "祝你每天都開開心心",
    "幸運寶貝，接下來每天也會繼續幸運",
    "愛你，每年都要一起過生日",
    "江湖路遠，幸好遇見你",
    "山河再遠，我都陪你",
    "許個願吧！我們一起完成！",
    "寶寶又大了一歲",
    "Happy Birthday",
    "抽到特別獎，你要實現我的願望！"
];
const WISH_SHOW_MS = 2500;      // 祝福語停留時間
const BURST_COUNT = 16;         // 點蛋糕時爆開的閃亮亮數量

const PHOTO_PAGES = 6;
const PHOTOS_PER_PAGE = 10;
const GIFT_CARDS = ["card-1.png", "card-2.png"];

const SPARKLE_COUNT = 36;
const SPARKLE_COLORS = ["#fff2c9", "#ffe39a", "#ffd466", "#fff8e2"];

// 人形的擠壓幅度比圓球小（覺得不自然可以改成更小，或告訴我改成晃動）
const SQUISH_HUMAN = [
    "scale(1.04, .96)",
    "scale(.96, 1.04)",
    "scale(1.03, .97) rotate(-1.5deg)",
    "scale(1.03, .97) rotate(1.5deg)",
    "skewX(2deg)",
    "skewX(-2deg)"
];

// 摸摸寵物的擠壓方式（會隨機換）
const SQUISH = [
    "scale(1.10, .90)",
    "scale(.90, 1.10)",
    "scale(1.06, .94) rotate(-3deg)",
    "scale(1.06, .94) rotate(3deg)",
    "skewX(5deg) scale(.96, 1.04)",
    "skewX(-5deg) scale(.96, 1.04)",
    "scale(1.12, .88) rotate(2deg)",
    "scale(.94, 1.06) rotate(-2deg)"
];

/* ==============================
   基本工具
============================== */

const $ = id => document.getElementById(id);
const stage = $("stage");

let stageScale = 1;

function fitStage() {
    stageScale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
    stage.style.transform = `translate(-50%, -50%) scale(${stageScale})`;
    document.body.classList.toggle("portrait", window.innerHeight > window.innerWidth && window.innerWidth < 900);
}
window.addEventListener("resize", fitStage);
fitStage();

document.addEventListener("dragstart", e => e.preventDefault());
document.addEventListener("contextmenu", e => { if (e.target.tagName === "IMG") e.preventDefault(); });

/* ==============================
   音樂與音效（全部由同一個音量控制）
============================== */

let masterVolume = 0.65;
let musicOn = true;           // 玩家有沒有開音樂
let track = "birthday";       // 目前「應該」播的曲子：birthday / bg / none

const bgm = new Audio(AUD + "bgmusic.mp3");
bgm.loop = true;
const birthdaySong = new Audio(AUD + "birthday.mp3");
birthdaySong.loop = true;

const clickSound = new Audio(AUD + "click.mp3");
const biteSound = new Audio(AUD + "bite.mp3");
const transformSound = new Audio(AUD + "transform.mp3");
const petSound = new Audio(AUD + "pet.mp3");

const video = $("rocketVideo");
const musicToggle = $("musicToggle");
const volumeControl = $("volumeControl");

function applyVolume() {
    bgm.volume = masterVolume;
    birthdaySong.volume = masterVolume;
    petSound.volume = masterVolume;
    video.volume = masterVolume;
}

function syncMusic() {
    const want = musicOn ? track : "none";

    if (want === "bg") {
        birthdaySong.pause();
        bgm.play().catch(() => {});
    } else if (want === "birthday") {
        bgm.pause();
        birthdaySong.play().catch(() => {});
    } else {
        bgm.pause();
        birthdaySong.pause();
    }

    musicToggle.classList.toggle("off", !musicOn);
}

function playEffect(proto) {
    const sound = proto.cloneNode();
    sound.volume = masterVolume;
    sound.play().catch(() => {});
}

const playClick = () => playEffect(clickSound);
const playBite = () => playEffect(biteSound);

volumeControl.addEventListener("input", () => {
    masterVolume = Number(volumeControl.value);
    applyVolume();
});
applyVolume();

musicToggle.addEventListener("click", () => {
    playClick();
    musicOn = !musicOn;
    syncMusic();
});

// 開始頁：瀏覽器要等玩家第一次操作才允許出聲
function tryStartMusic(event) {
    if (track !== "birthday" || !startScreen_isVisible()) return;
    if (event && event.target.closest && event.target.closest("#enterHouseButton")) return;
    syncMusic();
    window.removeEventListener("pointerdown", tryStartMusic);
    window.removeEventListener("keydown", tryStartMusic);
}
function startScreen_isVisible() {
    return !$("startScreen").classList.contains("hidden");
}
window.addEventListener("pointerdown", tryStartMusic);
window.addEventListener("keydown", tryStartMusic);
syncMusic();   // 有些瀏覽器允許直接播，被擋也沒關係

/* ==============================
   畫面切換
============================== */

const startScreen = $("startScreen");
const roomScreen = $("roomScreen");
const petScreen = $("petScreen");

function showScreen(screen) {
    [startScreen, roomScreen, petScreen].forEach(s => s.classList.toggle("hidden", s !== screen));
}

function showLayer(layer) { layer.classList.add("show"); }
function hideLayer(layer) { layer.classList.remove("show"); }

function enterHouse() {
    playClick();
    showScreen(roomScreen);
    birthdaySong.pause();
    birthdaySong.currentTime = 0;
    bgm.currentTime = 0;
    track = "bg";
    syncMusic();
}
$("enterHouseButton").addEventListener("click", enterHouse);

/* ==============================
   小屋：物件與寵物
============================== */

ROOM_OBJECTS.forEach(item => {
    const el = $(item.id);
    el.style.left = item.x + "px";
    el.style.top = item.y + "px";
    el.style.width = item.w + "px";
    el.style.height = item.w + "px";
    el.addEventListener("click", () => {
        playClick();
        item.action();
    });
});

ROOM_PETS.forEach(pet => {
    const el = $(pet.id);
    const speech = $(pet.speechId);
    let timer = null;

    el.style.left = pet.x + "px";
    el.style.top = pet.y + "px";
    el.style.width = pet.w + "px";

    speech.style.left = pet.x + "px";
    speech.style.top = (pet.y - pet.w - pet.speechGap) + "px";
    speech.style.width = pet.speechW + "px";

    el.addEventListener("click", () => {
        playClick();
        el.src = IMG + pet.key + "-smile.png";
        speech.classList.remove("hidden");

        clearTimeout(timer);
        timer = setTimeout(() => {
            el.src = IMG + pet.key + "-normal.png";
            speech.classList.add("hidden");
        }, SPEECH_DURATION);
    });
});

/* ==============================
   關閉按鈕（小頁面共用）
============================== */

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
        playClick();
        hideLayer($(button.dataset.close));
    });
});

/* ==============================
   禮物盒：賀卡
============================== */

const giftLayer = $("giftLayer");
let giftPage = 0;

function renderGift() {
    $("giftCardImage").src = IMG + GIFT_CARDS[giftPage];
    $("giftPageNumber").textContent = (giftPage + 1) + " / " + GIFT_CARDS.length;
}
function openGift() {
    giftPage = 0;
    renderGift();
    showLayer(giftLayer);
}
function turnGift(dir) {
    giftPage = (giftPage + dir + GIFT_CARDS.length) % GIFT_CARDS.length;
    renderGift();
}
$("giftPrevious").addEventListener("click", () => { playClick(); turnGift(-1); });
$("giftNext").addEventListener("click", () => { playClick(); turnGift(1); });

/* ==============================
   相簿
============================== */

const albumLayer = $("albumLayer");
const photoLayer = $("photoLayer");
const albumGrid = $("albumGrid");
const largePhoto = $("largePhoto");

let albumPage = 1;     // 1 ~ 6
let photoIndex = 0;    // 0 ~ 59（全部照片連續）

function photoSrc(page, n) {
    return IMG + "album/placeholder_" + page + "_" + n + ".jpg";
}

function renderAlbum() {
    albumGrid.innerHTML = "";
    for (let n = 1; n <= PHOTOS_PER_PAGE; n++) {
        const img = new Image();
        img.src = photoSrc(albumPage, n);
        img.alt = "照片 " + albumPage + "-" + n;
        img.loading = "lazy";
        img.addEventListener("click", () => {
            playClick();
            photoIndex = (albumPage - 1) * PHOTOS_PER_PAGE + (n - 1);
            openPhoto();
        });
        albumGrid.appendChild(img);
    }
    $("albumPageNumber").textContent = albumPage + " / " + PHOTO_PAGES;
}

function openAlbum() {
    albumPage = 1;
    renderAlbum();
    showLayer(albumLayer);
}

function turnAlbum(dir) {
    albumPage = ((albumPage - 1 + dir + PHOTO_PAGES) % PHOTO_PAGES) + 1;
    renderAlbum();
}
$("albumPrevious").addEventListener("click", () => { playClick(); turnAlbum(-1); });
$("albumNext").addEventListener("click", () => { playClick(); turnAlbum(1); });

function showPhoto() {
    const page = Math.floor(photoIndex / PHOTOS_PER_PAGE) + 1;
    const n = (photoIndex % PHOTOS_PER_PAGE) + 1;
    largePhoto.src = photoSrc(page, n);
}
function openPhoto() {
    showPhoto();
    hideLayer(albumLayer);
    showLayer(photoLayer);
}
function turnPhoto(dir) {
    const total = PHOTO_PAGES * PHOTOS_PER_PAGE;
    photoIndex = (photoIndex + dir + total) % total;
    showPhoto();
}
$("photoPrevious").addEventListener("click", () => { playClick(); turnPhoto(-1); });
$("photoNext").addEventListener("click", () => { playClick(); turnPhoto(1); });

$("exitPhotoView").addEventListener("click", () => {
    playClick();
    albumPage = Math.floor(photoIndex / PHOTOS_PER_PAGE) + 1;   // 回到這張照片所在的那一頁
    renderAlbum();
    hideLayer(photoLayer);
    showLayer(albumLayer);
});

/* ==============================
   閃亮亮特效
============================== */

function placeSpark(spark) {
    spark.style.left = (Math.random() * 100) + "%";
    spark.style.top = (Math.random() * 100) + "%";
    spark.style.fontSize = (16 + Math.random() * 42) + "px";
    const color = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];
    spark.style.color = color;
    spark.style.textShadow = `0 0 10px ${color}, 0 0 22px rgba(255, 200, 90, .75)`;
}

function buildSparkles(container) {
    for (let i = 0; i < SPARKLE_COUNT; i++) {
        const spark = document.createElement("span");
        spark.className = "spark";
        spark.textContent = "\u2726";
        placeSpark(spark);
        spark.style.animationDuration = (1.4 + Math.random() * 1.6) + "s";
        spark.style.animationDelay = (-Math.random() * 3) + "s";
        spark.addEventListener("animationiteration", () => placeSpark(spark));
        container.appendChild(spark);
    }
}
document.querySelectorAll(".sparkles").forEach(buildSparkles);

/* ==============================
   小火箭：影片
============================== */

const mvLayer = $("mvLayer");

function openMV() {
    track = "none";               // 看影片時背景音樂暫停（位置會保留）
    syncMusic();
    showLayer(mvLayer);
    video.currentTime = 0;
    video.volume = masterVolume;
    video.play().catch(() => {});
}

function closeMV() {
    video.pause();
    video.currentTime = 0;
    hideLayer(mvLayer);
    track = "bg";                 // 從剛才的位置接著播
    syncMusic();
}

/* ==============================
   大蛋糕展示
============================== */

const cakeLayer = $("cakeLayer");
const eaterTimers = [];

function runEater(img, startDelay) {
    let step = 0;
    function tick() {
        const s = EAT_STEPS[step];
        if (s.img) {
            img.src = IMG + s.img;
            img.style.visibility = "visible";
        } else {
            img.style.visibility = "hidden";
        }
        step = (step + 1) % EAT_STEPS.length;
        eaterTimers.push(setTimeout(tick, s.ms));
    }
    eaterTimers.push(setTimeout(tick, startDelay));
}

function stopEaters() {
    while (eaterTimers.length) clearTimeout(eaterTimers.pop());
}

/* ----- 點大蛋糕：彈一下、閃亮亮爆開、跳出祝福語 ----- */

const bigCake = $("bigCake");
const wishText = $("wishText");
let wishDeck = [];
let wishTimer = null;

function nextWish() {
    if (wishDeck.length === 0) {
        wishDeck = WISHES.slice().sort(() => Math.random() - 0.5);
    }
    return wishDeck.pop();
}

function burstSparkles(parent, x, y, z) {
    for (let i = 0; i < BURST_COUNT; i++) {
        const spark = document.createElement("span");
        const angle = Math.random() * Math.PI * 2;
        const dist = 160 + Math.random() * 230;
        const color = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];
        spark.className = "burstSpark";
        spark.style.left = x + "px";
        spark.style.top = y + "px";
        if (z) spark.style.zIndex = z;
        spark.textContent = "\u2726";
        spark.style.fontSize = (20 + Math.random() * 34) + "px";
        spark.style.color = color;
        spark.style.textShadow = `0 0 10px ${color}, 0 0 22px rgba(255, 200, 90, .75)`;
        spark.style.setProperty("--dx", Math.cos(angle) * dist + "px");
        spark.style.setProperty("--dy", Math.sin(angle) * dist * 0.8 + "px");
        spark.addEventListener("animationend", () => spark.remove());
        parent.appendChild(spark);
    }
}

function hideWish() {
    clearTimeout(wishTimer);
    wishText.classList.remove("show");
}

bigCake.addEventListener("click", () => {
    playClick();

    bigCake.animate(
        [{ scale: 1 }, { scale: 1.12 }, { scale: 0.97 }, { scale: 1 }],
        { duration: 450, easing: "ease-out" }
    );
    burstSparkles($("showcase"), 887, 260);

    wishText.textContent = nextWish();
    wishText.classList.add("show");
    clearTimeout(wishTimer);
    wishTimer = setTimeout(hideWish, WISH_SHOW_MS);
});

function openCake() {
    hideWish();
    track = "birthday";
    birthdaySong.currentTime = 0;
    syncMusic();
    showLayer(cakeLayer);

    stopEaters();
    $("eaterLeft").style.visibility = "visible";
    $("eaterRight").style.visibility = "visible";
    runEater($("eaterLeft"), 0);
    runEater($("eaterRight"), 2600);   // 右邊錯開，不會兩邊同時吃
}

function closeCake() {
    hideWish();
    stopEaters();
    hideLayer(cakeLayer);
    birthdaySong.pause();
    birthdaySong.currentTime = 0;
    track = "bg";
    syncMusic();
}

document.querySelectorAll(".exitCelebration").forEach(button => {
    button.addEventListener("click", () => {
        playClick();
        if (mvLayer.classList.contains("show")) closeMV();
        if (cakeLayer.classList.contains("show")) closeCake();
    });
});

/* ==============================
   寵物小屋
============================== */

const petMain = $("petMain");
const paw = $("paw");
const foodButton = $("foodButton");
const feedingCake = $("feedingCake");

let currentPet = 0;
let petTouching = false;
let feeding = false;
let feedTimers = [];
let squishTimer = null;
let lastSquish = -1;
let isHuman = false;
let humanTimer = null;
let transforming = false;

function petImage(smile) {
    const p = PET_ROOM_PETS[currentPet];
    return IMG + (isHuman ? p.human : p.ball) + (smile ? "-smile.png" : "-normal.png");
}

function showCurrentPet() {
    petMain.src = petImage(false);
    petMain.style.transform = "";
    $("petName").textContent = PET_ROOM_PETS[currentPet].name;
}

function resetHuman() {
    clearTimeout(humanTimer);
    humanTimer = null;
    isHuman = false;
    transforming = false;
}

function openPetRoom() {
    resetHuman();
    currentPet = Math.floor(Math.random() * PET_ROOM_PETS.length);
    showCurrentPet();
    showScreen(petScreen);
}

function closePetRoom() {
    stopPetTouch();
    resetFeeding();
    resetHuman();
    showScreen(roomScreen);
}

function changePet(dir) {
    if (feeding || petTouching) return;
    resetHuman();                      // 切換寵物時一律回到圓球
    currentPet = (currentPet + dir + PET_ROOM_PETS.length) % PET_ROOM_PETS.length;
    showCurrentPet();
}

$("petReturn").addEventListener("click", () => { playClick(); closePetRoom(); });
$("petPrevious").addEventListener("click", () => { playClick(); changePet(-1); });
$("petNext").addEventListener("click", () => { playClick(); changePet(1); });

/* ----- 摸摸 ----- */

function applySquish() {
    const set = isHuman ? SQUISH_HUMAN : SQUISH;
    let n;
    do { n = Math.floor(Math.random() * set.length); } while (n === lastSquish);
    lastSquish = n;
    petMain.style.transform = "translate(-50%, -100%) " + set[n];
}

function movePaw(event) {
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / stageScale;
    const y = (event.clientY - rect.top) / stageScale;
    paw.style.left = (x - 80) + "px";
    paw.style.top = (y - 80) + "px";
}

function startPetTouch(event) {
    if (feeding || petTouching || transforming) return;
    event.preventDefault();
    petTouching = true;

    petMain.src = petImage(true);
    petScreen.classList.add("touching");

    applySquish();
    squishTimer = setInterval(applySquish, 420);

    paw.classList.remove("hidden");
    movePaw(event);

    // 摸摸聲：按住時一直循環
    petSound.loop = true;
    if (petSound.paused || petSound.ended) {
        petSound.currentTime = 0;
        petSound.play().catch(() => {});
    }
}

function stopPetTouch() {
    if (!petTouching) return;
    petTouching = false;

    clearInterval(squishTimer);
    squishTimer = null;
    petScreen.classList.remove("touching");
    paw.classList.add("hidden");

    petMain.src = petImage(false);
    petMain.style.transform = "";

    // 放開後讓這一輪播完再停
    petSound.loop = false;
}

petMain.addEventListener("pointerdown", startPetTouch);
window.addEventListener("pointermove", event => { if (petTouching) movePaw(event); });
window.addEventListener("pointerup", stopPetTouch);
window.addEventListener("pointercancel", stopPetTouch);

/* ----- 餵蛋糕 ----- */

function resetFeeding() {
    feedTimers.forEach(clearTimeout);
    feedTimers = [];
    feeding = false;
    feedingCake.getAnimations().forEach(a => a.cancel());
    feedingCake.classList.add("hidden");
    foodButton.classList.remove("hidden");
}

function feedPet() {
    if (feeding || petTouching) return;
    feeding = true;

    foodButton.classList.add("hidden");
    petMain.src = petImage(true);   // 吃蛋糕期間笑臉
    feedingCake.src = IMG + "cake-whole.png";
    feedingCake.classList.remove("hidden");

    feedingCake.animate(
        [
            { transform: "translateX(-50%) translateY(-800px)" },
            { transform: "translateX(-50%) translateY(0)" }
        ],
        { duration: FEED.drop, easing: "ease-in" }
    );

    feedTimers.push(setTimeout(() => {
        playBite();
        feedingCake.src = IMG + "cake-bite-1.png";
    }, FEED.bite1));

    feedTimers.push(setTimeout(() => {
        playBite();
        feedingCake.src = IMG + "cake-bite-2.png";
    }, FEED.bite2));

    feedTimers.push(setTimeout(() => {
        playBite();                       // 消失時也有音效
        resetFeeding();
        showCurrentPet();                 // 吃完恢復普通表情
    }, FEED.vanish));
}

foodButton.addEventListener("click", () => { playClick(); feedPet(); });

/* ----- 變身：圓球 <-> 人形 ----- */

function doTransform() {
    transforming = true;
    playEffect(transformSound);

    petMain.animate(
        [{ scale: 1 }, { scale: 1.12 }, { scale: 0.97 }, { scale: 1 }],
        { duration: 500, easing: "ease-out" }
    );
    burstSparkles(petScreen, 887, TRANSFORM_BURST_Y, 45);

    setTimeout(() => {
        if (!transforming) return;          // 中途離開寵物屋就不換了
        isHuman = !isHuman;
        petMain.src = petImage(false);
        petMain.style.transform = "";

        clearTimeout(humanTimer);
        humanTimer = null;
        if (isHuman) humanTimer = setTimeout(autoRevert, HUMAN_DURATION);
    }, TRANSFORM_SWAP_MS);

    setTimeout(() => { transforming = false; }, 520);
}

// 1 分鐘到了自動變回圓球；如果她正在摸摸或餵蛋糕，就等結束再變
function autoRevert() {
    if (!isHuman) return;
    if (petTouching || feeding || transforming) {
        humanTimer = setTimeout(autoRevert, 400);
        return;
    }
    doTransform();
}

$("transformButton").addEventListener("click", () => {
    playClick();
    if (feeding || petTouching || transforming) return;
    doTransform();
});

/* ==============================
   預先載入常用圖片
============================== */

[
    "cake-whole.png", "cake-bite-1.png", "cake-bite-2.png",
    "mou-smile.png", "shi-smile.png", "mou-speech.png", "shi-speech.png",
    "card-1.png", "card-2.png"
].forEach(name => { new Image().src = IMG + name; });

PET_ROOM_PETS.forEach(p => {
    ["-normal.png", "-smile.png"].forEach(suffix => {
        new Image().src = IMG + p.ball + suffix;
        new Image().src = IMG + p.human + suffix;
    });
});

/* ==============================
   初始化
============================== */

showScreen(startScreen);
fitStage();
