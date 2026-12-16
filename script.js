//#region Global Variables
// counter sfx
var audioList = [
    new Audio("audio/spoil.ogg"),
    new Audio("audio/araara1.ogg"),
    new Audio("audio/ehehehe.ogg"),
    new Audio("audio/iikoiiko.ogg"),
    new Audio("audio/maa.ogg"),
    new Audio("audio/yoshiyosh.ogg")
];

for (const audio of audioList) {
    audio.preload = "auto";
};

var counter = 0;
var lastThreeSecondsCounter = 0;
var temporaryCounter = 0;
// var firstSquish = true;

var grid_element = document.querySelector("#grid");
var msnry;

var playerReady = false;


// TODO: add the concerts. it sucks not knowing how to mod umamusume and being global
// so i dont have access to all of the concerts so i may have to use other people's videos
var videoIds = [
    { id: "L1x6ylQxaa4", title: "Umapyoi Legend" }
];


const IMPLEMENTATED_DATETIME = new Date("2027-07-06T22:00:00Z");

// Backend for the coddle counter, picked from where the page is served so
// script.js never needs editing between local testing and production:
//  - localhost / 127.0.0.1 -> local `wrangler dev` on port 8787 (same
//    hostname as the page; the worker allows any localhost origin locally)
//  - anywhere else         -> the production worker
// The production worker rejects localhost origins, so a local page always
// needs a local worker running.
const LOCAL_HOSTNAMES = ["localhost", "127.0.0.1"];
const CODDLE_API_URL = LOCAL_HOSTNAMES.includes(location.hostname)
    ? `http://${location.hostname}:8787/api/v1/coddle`
    : "https://servercreek.kraleon3558.workers.dev/api/v1/coddle";
//#endregion

//#region Autostart
function autorun() {                
    loadVideos();
    coddle();
    loadImages();
    removePreloads();
    updateCountdown();
}

function coddle() {
    setCoddleCounter();
    setTimeout(coddle, 3000)
}

function setCoddleCounter() {
    var counterElement = document.getElementById("counter");
    
    var req = new XMLHttpRequest();
    req.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {
            var data = JSON.parse(this.responseText);
            counter = data.coddles;
            temporaryCounter = 0;
            counterElement.textContent = (counter + lastThreeSecondsCounter).toLocaleString();
        }
    }

    req.open("POST", CODDLE_API_URL);
    var bodyString = JSON.stringify({"coddles": lastThreeSecondsCounter})
    temporaryCounter = lastThreeSecondsCounter;
    lastThreeSecondsCounter = 0;
    req.send(bodyString);
}

function loadVideos() {
    var videoItemContainer = document.getElementById("video-item-container");
    var counter = 0;

    for (const video of videoIds) {
        counter++;
        let thumbnailId = `thumbnail${counter}`;
        let playerId = `player${counter}`;

        var videoItem = document.createElement("div");
        videoItem.classList.add("video-item");
        videoItem.setAttribute("data-videoId", video.id);

        // Wrapper holds both the image and the overlay title.
        // It takes the thumbnailId so createPlayer() hides image + title together.
        var thumbWrapper = document.createElement("div");
        thumbWrapper.classList.add("thumbnail-wrapper");
        thumbWrapper.id = thumbnailId;
        thumbWrapper.onclick = function () { createPlayer(video.id, playerId, thumbnailId); };

        var thumbnail = document.createElement("img");
        thumbnail.loading = "lazy";
        thumbnail.src = `https://img.youtube.com/vi/${video.id}/maxresdefault.jpg`;
        thumbnail.alt = video.title || "";
        thumbWrapper.appendChild(thumbnail);

        if (video.title) {
            var titleOverlay = document.createElement("div");
            titleOverlay.classList.add("video-title-overlay");
            titleOverlay.textContent = video.title;
            thumbWrapper.appendChild(titleOverlay);
        }

        videoItem.appendChild(thumbWrapper);

        var player = document.createElement("div");
        player.id = playerId;
        videoItem.appendChild(player);

        videoItemContainer.appendChild(videoItem);
    };
}

/**
 * Builds the photo gallery from images.json ([{ link, img }]) in random order.
 *
 * Masonry (masonry-layout, loaded from unpkg in index.html) makes a
 * Pinterest-style grid. Images of different heights are packed into columns
 * with no vertical gaps. Masonry absolutely positions every `.grid-item`
 * inside #grid. The column width comes from the CSS (.grid-item width plus
 * the media queries), not from JS; `percentPosition: true` keeps items
 * positioned in % so the grid stays aligned when the window resizes.
 *
 * An image's real height is unknown until it loads, so:
 *  - Each <img> gets equal width/height attributes. Because the CSS sets
 *    width:100%; height:auto, the browser treats them as a 1:1 aspect ratio
 *    and reserves a square placeholder. The breakpoints in the if/else
 *    mirror the column counts in style.css (1-6 columns, minus 10px of
 *    margin).
 *  - When each image finishes loading, msnry.layout() re-packs the grid
 *    around its true size.
 */
function loadImages() {
    var req = new XMLHttpRequest();
    req.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {
            var data = JSON.parse(this.responseText);
            data = data.sort(() => Math.random() - 0.5)

            var contentWidth = window.innerWidth * 0.8
            var placeholderWidth = 0

            if (window.innerWidth <= 500) {
                placeholderWidth = contentWidth - 10;
            } else if (window.innerWidth <= 854) {
                placeholderWidth = contentWidth * 0.5 - 10;
            } else if (window.innerWidth <= 1280) {
                placeholderWidth = contentWidth / 3 - 10;
            } else if (window.innerWidth <= 1920) {
                placeholderWidth = contentWidth * 0.25 - 10;
            } else if (window.innerWidth <= 2240) {
                placeholderWidth = contentWidth * 0.2 - 10;
            } else {
                placeholderWidth = contentWidth / 6 - 10;
            }

            for (const entry of data) {                            
                var twitter_link = document.createElement("a");
                twitter_link.href = entry.link;
                twitter_link.target = "_blank";
                twitter_link.classList.add("twitter-link");
                twitter_link.classList.add("grid-item");

                var twitter_img = document.createElement("img");
                twitter_img.loading = "lazy";
                twitter_img.src = entry.img;
                twitter_img.width = placeholderWidth;
                twitter_img.height = placeholderWidth;
                twitter_img.classList.add("twitter-img");
                twitter_img.alt = "";
                twitter_img.addEventListener("load", function() {
                    msnry.layout();
                });

                twitter_link.appendChild(twitter_img);
                grid_element.appendChild(twitter_link);
            }

            msnry = new Masonry( grid_element, {
                itemSelector: '.grid-item',
                percentPosition: true
            });
        }                                
    }

    req.open("GET", "images.json");
    req.send();  
}

function removePreloads() {
    var preloads = [...document.getElementsByClassName("preload")]; // What the mun~ is this???

    for (const preload of preloads) {
        document.body.removeChild(preload);
    }
}
//#endregion

//#region Counter Button
function counterClick() {
    var counterElement = document.getElementById("counter");
    lastThreeSecondsCounter += 1;
    counterElement.textContent = (counter + lastThreeSecondsCounter + temporaryCounter).toLocaleString();

    var audio = playCoddle();
    animateCreek(audio);
}

// old code
// function playMun() {
//     var audio;

//     if (firstSquish) {
//         firstSquish = false;
//         audio = audioList[0].cloneNode();
//     } else {
//         var random = Math.floor(Math.random() * (audioList.length - 1)) + 1;
//         audio = audioList[random].cloneNode();
//     }

//     audio.play();
//     return audio;
// }

function playCoddle() {
    // Initial logic
    var audio = audioList[0].cloneNode();
    audio.play();

    // this replacement trick makes it so that firstSquish doesnt have to be checked false every time
    // the performance impact is negligible but its good to learn
    playCoddle = function () {
        // ignore the magic numbers, this stops [0] from being played
        var random = Math.floor(Math.random() * (audioList.length - 1)) + 1;
        var audio = audioList[random].cloneNode();
        audio.play();
        return audio;
    };

    return audio;
}

function animateCreek(audio) {
    var random = Math.floor(Math.random() * 2) + 1;
    var elem = document.createElement("img");
    elem.src = `img/ChibiCreek${random}.png`;
    elem.style.position = "fixed";
    elem.style.zIndex = "99";
    elem.style.pointerEvents = "none";

    // Random side and vertical position
    var fromLeft = Math.random() < 0.5;
    var topPos = Math.floor(Math.random() * (window.innerHeight - 256));
    elem.style.top = topPos + "px";

    var prop = fromLeft ? "left" : "right";
    var offScreen = "-256px";
    var onScreen = "0px";

    // Start off-screen
    elem.style[prop] = offScreen;

    // Flip so the image faces inward toward the screen
    if (fromLeft) {
        elem.style.transform = "scaleX(-1)";
    }

    document.body.appendChild(elem);

    // Force reflow so the browser registers the start position
    // before the transition begins
    void elem.offsetWidth;

    var slideInMs = 400;
    var slideOutMs = 300;

    // Slide in: deceleration (fast start, gentle stop)
    elem.style.transition = prop + " " + slideInMs + "ms cubic-bezier(0.0, 0.0, 0.2, 1.0)";
    elem.style[prop] = onScreen;

    // Slide back off-screen: acceleration (gentle start, fast exit)
    audio.addEventListener("ended", function () {
        elem.style.transition = prop + " " + slideOutMs + "ms cubic-bezier(0.4, 0.0, 1.0, 0.0)";
        elem.style[prop] = offScreen;

        elem.addEventListener("transitionend", function () {
            elem.remove();
        });
        this.remove();
    });
}
//#endregion

//#region YouTube player
var tag = document.createElement('script');

tag.src = "https://www.youtube.com/iframe_api";
var firstScriptTag = document.getElementsByTagName('script')[0];
firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

function onYouTubeIframeAPIReady() {
    playerReady = true;
}

function createPlayer(videoId, playerId, thumbnailId) {
    if (playerReady) {
        var thumbnail = document.getElementById(thumbnailId);
        thumbnail.style.display = "none";
        new YT.Player(playerId, {
            height: "100%",
            width: "100%",
            videoId: videoId,
            playerVars: {
                "playsinline": 1
            },
            events: {
                "onReady": onPlayerReady,
                "onStateChange": onPlayerStateChange
            }
        });
    } else {
        setTimeout(function () { createPlayer(videoId, playerId, thumbnailId); }, 1000);
    }
}

function onPlayerReady(event) {
    event.target.playVideo();
}

function onPlayerStateChange(event) {
    if (event.data == YT.PlayerState.ENDED) {
        event.target.stopVideo();
    }
}
//#endregion

//#region Countdown
function updateCountdown() {
    let countdownHeader = document.getElementById("implementation-header");
    let countdownElement = document.getElementById("implementation-countdown");

    let now = new Date();

    if (now >= IMPLEMENTATED_DATETIME) {
        countdownHeader.textContent = "Warfare Creek is available in the English version now! 🥳🎉";
        countdownElement.textContent = "";
        return;
    }

    let seconds = Math.floor((IMPLEMENTATED_DATETIME - now) / 1000);

    countdownElement.textContent = generateCountdownString(seconds);

    setTimeout(updateCountdown, 1000);
}

function generateCountdownString(input_seconds) {
    let days = Math.floor(input_seconds / (60 * 60 * 24));
    let hours = Math.floor((input_seconds % (60 * 60 * 24)) / (60 * 60));
    let minutes = Math.floor((input_seconds % (60 * 60)) / 60);
    let seconds = Math.floor(input_seconds % 60);

    return `${days} day${days === 1 ? '' : 's'}, ${hours} hour${hours === 1 ? '' : 's'}, ${minutes} minute${minutes === 1 ? '' : 's'}, ${seconds} second${seconds === 1 ? '' : 's'}`;
}
//#endregion

window.onload = autorun;
