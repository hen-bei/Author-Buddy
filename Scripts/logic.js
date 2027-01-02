const HATS = [
  { id:"Bow",    icon:"🎀", img:"art/accessories/big-room-bow.png", cost:50 },
  { id:"Flower", icon:"🌻", img:"art/accessories/big-room-flower-hat.png", cost:100 },
  { id:"Tophat", icon:"🎩", img:"art/accessories/big-room-tophat.png", cost:150 },
  { id:"Sprout", icon:"🌱", img:"art/accessories/big-room-sprout.png", cost:200 },
  { id:"Crown",  icon:"👑", img:"art/accessories/big-room-crown.png", cost:400 }
];

const $ = id => document.getElementById(id);
const save = JSON.parse(localStorage.getItem("catWriter")) ||
  { text:"", best:0, yarn:0, owned:[], wearing:null };
let napTimer;

// Immediately repeated words don't count ("cat cat cat" = 1)
function countWords(text) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return words.filter((w, i) => w !== words[i - 1]).length;
}

const hatIcon = (hat, size) => hat.img
  ? `<img src="${hat.img}" alt="${hat.id}" style="height:${288}px; image-rendering:pixelated; vertical-align:middle;">`
  : hat.icon;

// x and y are the starting spot, h is the height on screen
const DECOR = [
  { id:"Couch", img:"art/couch-art/couch.png", cost:30, x:0, y:0, h:288,
      styles:[
        { name:"Original Couch", img:"art/couch-art/couch.png",     cost:20 },
        { name:"Royal Pink Couch",      img:"art/couch-art/couch-royal-pink.png", cost:20 },
        { name:"Royal Blue Couch",      img:"art/couch-art/couch-royal-blue.png", cost:20 },
        { name:"Red Couch", img:"art/couch-art/couch-red.png", cost:20 },
        { name:"Prussian Blue Couch", img:"art/couch-art/couch-prussian-blue.png", cost:20 }
      ] 
  },
  { id:"Plant", img:"art/plant-art/big-room-dead-plant.png", aliveImg:"art/plant-art/big-room-alive-plant.png", requires:"Dresser", dryMinutes:5, cost:60, x:0, y:0, h:288 },
  { id:"End Table", img:"art/misc-big-items/flower-alive.png", cost:100, x:0, y:0, h:288 },
  { id:"Dresser", img:"art/dresser-art/big-room-dresser.png", cost:40, x:0, y:0, h:288 },
  { id:"Yarn Picture", img:"art/wall-art/big-room-yarn-pic.png", cost:10, x:0, y:0, h:288 },
  { id:"Plant Picture", img:"art/wall-art/big-room-plant-pic.png", cost:10, x:0, y:0, h:288 },
  { id:"Mouse Picture", img:"art/wall-art/big-room-mouse-pic.png", cost:10, x:0, y:0, h:288 },
  { id:"Brown Mouse", img:"art/mice/big-room-brown-mouse.png", requires:"Couch", group:"mice", cost:40, x:0, y:0, h:288 },
  { id:"Gray Mouse", img:"art/mice/big-room-gray-mouse.png",  requires:"Couch", group:"mice", cost:40, x:0, y:0, h:288 },
  { id:"Purple Mouse", img:"art/mice/big-room-purple-mouse.png", requires:"Dresser", group:"mice", cost:40, x:0, y:0, h:288 },
  { id:"Green Mouse", img:"art/mice/big-room-green-mouse.gif", group:"mice", cost:40, x:0, y:0, h:288 },
  { id:"Big Item", img:"art/misc-big-items/big-room-cat-tree.png", cost:400, x:0, y:0, h:288,
    styles:[
      { name:"Cat Tree", img:"art/misc-big-items/big-room-cat-tree.png", cost:0 },
      { name:"Big Plant", img:"art/misc-big-items/big-plant.png", cost:20 },
      { name:"Holiday Tree", img:"art/misc-big-items/holiday-tree.png", cost:0 },
      { name:"Cherry Tree", img:"art/misc-big-items/cherry-tree.png", cost:20 },
      { name:"Bookshelf", img:"art/misc-big-items/book-shelf.png", cost:50 },
      { name:"Table", img:"art/misc-big-items/table-and-stool.png", cost:20 }
    ]
   },
  { id:"Yellow Mouse", img:"art/mice/big-room-yellow-mouse.gif", requires:"Big Item", group:"mice", cost:50, x:0, y:0, h:288 },
  { id:"Bed", img:"art/bed-art/bed-pink.png", cost:50, x:0, y:0, h:288, styles:[
    { name:"Pink Bed", img:"art/bed-art/bed-pink.png", cost:0 },
    { name:"Blue Bed", img:"art/bed-art/bed-blue.png", cost:20 },
    { name:"Green Bed", img:"art/bed-art/bed-green.png", cost:20 },
    { name:"Red Bed", img:"art/bed-art/bed-red.png", cost:20 },
    { name:"Mint Bed", img:"art/bed-art/bed-mint.png", cost:20 }
  ] },
  { id:"String Lights", img:"art/wall-art/fairy-lights.png", cost:30, x:0, y:0, h:288, styles:[
    { name:"Fairy Lights", img:"art/wall-art/fairy-lights.png", cost:0 },
    { name:"Holiday Lights", img:"art/wall-art/holiday-lights.png", cost:0 }
  ] },
  { id:"Light", img:"art/light-art/lamp-green.png", cost:100, x:0, y:0, h:288, styles:[
    { name:"Green Lamp", img:"art/light-art/lamp-green.png", cost:0 },
    { name:"Sconce", img:"art/light-art/sconce.png", cost:50 },
    { name:"Pink Lamp", img:"art/light-art/lamp-pink.png", cost:20 },
    { name:"Blue Lamp", img:"art/light-art/lamp-blue.png", cost:20 },
    { name:"Purple Lamp", img:"art/light-art/lamp-purple.png", cost:20 }
  ] },

];
save.decor = save.decor || {};

const decorImgs = {};
DECOR.forEach(item => {
  const img = document.createElement("img");
  img.src = item.img;
  img.className = "decor";
  img.style.height = item.h + "px";
  img.draggable = false;
  $("room").appendChild(img);
  decorImgs[item.id] = img;
});

const openStyles = new Set();

function renderDecor() {
  $("decorShop").innerHTML = "";
  $("miceShop").innerHTML = "";
  DECOR.forEach(item => {
    const spot = save.decor[item.id]; // exists once bought
    const img = decorImgs[item.id];
    const parent = item.requires && save.decor[item.requires]; // the item, once bought
    const locked = item.requires && !parent;
    const parentShown = !item.requires || (parent && parent.shown);
    img.style.display = spot && spot.shown && parentShown ? "" : "none";
    img.style.left = item.x + "px";
    img.style.top = item.y + "px";

    const b = document.createElement("button");
    b.innerHTML = !spot ? `${item.id} ${item.cost} <img src="art/misc-small/yarn.png" alt="yarn" style="height:24px; image-rendering:pixelated; vertical-align:middle;">`
                  : spot.shown ? `Put away ${item.id}` : `Place ${item.id}`;
    b.disabled = locked || (!spot && save.yarn < item.cost);
    if (locked) b.textContent = `🔒 ${item.id} (needs ${item.requires})`;
    b.onclick = () => {
      if (spot) spot.shown = !spot.shown;
      else { save.yarn -= item.cost; save.decor[item.id] = { x:item.x, y:item.y, shown:true }; }
      render();
    };
    
    $(item.group === "mice" ? "miceShop" : "decorShop").appendChild(b);

    if (item.styles && spot) {
      spot.ownedStyles = spot.ownedStyles || [item.styles[0].img];
      spot.style = spot.style || item.styles[0].img;
      img.src = spot.style;

      const menu = document.createElement("details");
      menu.innerHTML = `<summary>🎨 ${item.id} styles</summary>`;
      menu.open = openStyles.has(item.id);
      menu.ontoggle = () => {
        if (!menu.isConnected) return;
        menu.open ? openStyles.add(item.id) : openStyles.delete(item.id);
      };
      $("decorShop").appendChild(menu);

      item.styles.forEach(style => {
        const owned = spot.ownedStyles.includes(style.img);
        const s = document.createElement("button");
        s.textContent = spot.style === style.img ? `✅ ${style.name}`
                      : owned ? `Use ${style.name}`
                      : `${style.name} ${style.cost} 🧶`;
        s.disabled = spot.style === style.img || (!owned && save.yarn < style.cost);
        s.onclick = () => {
          if (!owned) { save.yarn -= style.cost; spot.ownedStyles.push(style.img); }
          spot.style = style.img;
          render();
        };
        menu.appendChild(s);
      });
    }

    if (item.aliveImg) {
      const timeLeft = spot && spot.wateredAt
        ? spot.wateredAt + item.dryMinutes * 60000 - Date.now()
        : 0;

      img.src = timeLeft > 0 ? item.aliveImg : item.img;
      img.style.pointerEvents = "auto";   // let this one be clicked
      img.style.cursor = "pointer";
      img.onclick = () => {
        spot.wateredAt = Date.now();
        render();
      };

      // redraw when it's due to dry up
      clearTimeout(item.timer);
      if (timeLeft > 0) item.timer = setTimeout(render, timeLeft);
    }
  });
}

function render() {
  renderDecor();
  localStorage.setItem("catWriter", JSON.stringify(save));
  $("stats").innerHTML = `${countWords(save.text)} words · ${save.yarn} <img src="art/misc-small/yarn.png" alt="yarn" style="height:24px; image-rendering:pixelated; vertical-align:middle;">`;
  const worn = HATS.find(h => h.id === save.wearing);
  $("hat").innerHTML = worn ? hatIcon(worn, 45) : "";
  $("shop").innerHTML = "";
  HATS.forEach(hat => {
    const owned = save.owned.includes(hat.id);
    const b = document.createElement("button");
    b.innerHTML = owned ? `Wear ${hat.icon}` : `${hat.icon} ${hat.cost} <img src="art/misc-small/yarn.png" alt="yarn" style="height:24px; image-rendering:pixelated; vertical-align:middle;">`;
    b.disabled = !owned && save.yarn < hat.cost;
    b.onclick = () => {
      if (!owned) { save.yarn -= hat.cost; save.owned.push(hat.id); }
      save.wearing = hat.id;
      render();
    };
    $("shop").appendChild(b);
  });
}

$("text").value = save.text;
$("text").oninput = () => {
  save.text = $("text").value;
  // Only pay for progress past your best, so deleting costs nothing
  const count = countWords(save.text);
  if (count > save.best) { save.yarn += count - save.best; save.best = count; }
  $("catImg").src = currentCat().img;
  $("hat").classList.remove("onfloor"); // awake: hat on
  clearTimeout(napTimer);
  napTimer = setTimeout(() => {
    $("catImg").src = currentCat().nap;   
    $("hat").classList.add("onfloor");    // asleep: hat on floor
  }, 5000);
  render();
};

$("newPage").onclick = () => {
  if (!confirm("Clear the page? Copy anything you want to keep first.")) return;
  save.text = $("text").value = "";
  save.best = 0;
  render();
};

// Music: on by default, loops an audio file
const song = new Audio("art/music/lofiBeat.mp3");
song.loop = true;
song.volume = 0.4; // 0 to 1
let musicOn = localStorage.getItem("musicOn") !== "no";

function startMusic() {
  if (musicOn && song.paused) song.play().catch(() => {}); // ignore if blocked
}
startMusic();
document.addEventListener("click", startMusic);
document.addEventListener("keydown", startMusic);

$("music").onclick = () => {
  musicOn = !song.paused ? false : true;
  localStorage.setItem("musicOn", musicOn ? "yes" : "no");
  if (musicOn) startMusic();
  else song.pause();
};

render();

$("download").onclick = () => {
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
  const name = $("filename").value.trim().replace(/[\\/:*?"<>|]/g, "-") || "my-writing";

  const file = new Blob([save.text], { type: "text/plain" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `${name}_${stamp}.txt`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// Window that changes with the time of day
const windowImg = document.createElement("img");
windowImg.className = "decor";
windowImg.alt = "window";
windowImg.style.left = "0px";
windowImg.style.top = "0px";
windowImg.style.height = "288px";
$("room").prepend(windowImg); // prepend keeps it behind the furniture and cat

function updateWindow() {
  const hour = new Date().getHours(); // 0 to 23, the visitor's local time
  let time = "night";
  if (hour >= 6 && hour < 17) time = "day";          // 6am to 5pm
  else if (hour >= 17 && hour < 20) time = "evening"; // 5pm to 8pm
  windowImg.src = `art/windows/window-${time}.gif`;
}

updateWindow();
setInterval(updateWindow, 60000); // check again every minute

// free wall colors and patterns
const WALLS = [
  { name:"Original", img:"art/backgrounds/cat-room-background-large.png" },
  { name:"Blue",     img:"art/backgrounds/blue-back.png" },
  { name:"Stripes",  img:"art/backgrounds/stripe-back.png" },
  { name:"White",     img:"art/backgrounds/white-back.png" },
  { name:"Roses", img:"art/backgrounds/rose-back.png" }
];

function renderWalls() {
  const current = WALLS.find(w => w.name === save.wall) || WALLS[0];
  $("room").style.backgroundImage = `url("${current.img}")`;

  $("wallShop").innerHTML = "";
  WALLS.forEach(wall => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = wall === current ? `✅ ${wall.name}` : wall.name;
    b.disabled = wall === current;
    b.onclick = () => {
      save.wall = wall.name;
      renderWalls();
      render(); // saves the choice
    };
    $("wallShop").appendChild(b);
  });
}

renderWalls();

// dark mode for the text box
function showTheme() {
  document.querySelector("textarea").classList.toggle("dark", !!save.dark);
  $("darkToggle").textContent = save.dark ? "Light paper" : "Dark paper";
}

$("darkToggle").onclick = () => {
  save.dark = !save.dark;
  showTheme();
  render(); // saves the choice
};

showTheme();

// cat color dropdown
const CATS = [
  { name:"Cheese", img: "art/cat-files/cheese-cat.gif", nap: "art/cat-files/cheese-nap.gif"},
  { name:"Black",    img:"art/cat-files/black-cat.gif", nap: "art/cat-files/black-nap.gif" },
  { name:"Brown",    img:"art/cat-files/brown-cat.gif", nap: "art/cat-files/brown-nap.gif" },
  { name:"Tuxedo",    img:"art/cat-files/tux-cat.gif", nap: "art/cat-files/tux-nap.gif" },
  { name:"Gray",    img:"art/cat-files/gray-cat.gif", nap: "art/cat-files/gray-nap.gif" },
];

function currentCat() {
  return CATS.find(c => c.name === save.catColor) || CATS[0];
}

function renderCats() {
  const current = currentCat();
  $("catImg").src = current.img;

  $("catShop").innerHTML = "";
  CATS.forEach(cat => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = cat === current ? `✅ ${cat.name}` : cat.name;
    b.disabled = cat === current;
    b.onclick = () => {
      save.catColor = cat.name;
      renderCats();
      render(); // saves the choice
    };
    $("catShop").appendChild(b);
  });
}

renderCats();


// word goal
(() => {
  const input = $("goalInput");
  input.value = localStorage.getItem("wordGoal") || 250;

  const getGoal = () => Math.max(1, Math.floor(Number(input.value)) || 1);
  const getBonus = () => Math.floor(getGoal() / 5); // 250 words = 50 bonus yarn
  const claimedToday = () => save.goalDay === new Date().toDateString();

  function updateGoal() {
    const words = countWords(save.text);
    const goal = getGoal();
    const percent = Math.min(100, words / goal * 100);

    $("goalFill").style.width = percent + "%";
    $("goalCat").style.left = percent + "%";

    let message = `${words} / ${goal} words`;
    if (percent === 100) message = `🎉 Goal reached! ${words} words`;
    message += claimedToday() ? " · daily bonus collected ✅" : ` · bonus: ${getBonus()} <img src="art/misc-small/yarn.png" alt="yarn" style="height:24px; image-rendering:pixelated; vertical-align:middle;">`;
    $("goalText").innerHTML = message;
  }

  $("text").addEventListener("input", () => {
    if (!claimedToday() && countWords(save.text) >= getGoal()) {
      save.yarn += getBonus();
      save.goalDay = new Date().toDateString();
      render(); // shows and saves the new yarn
    }
    updateGoal();
  });

  input.addEventListener("input", () => {
    localStorage.setItem("wordGoal", input.value);
    updateGoal();
  });

  $("newPage").addEventListener("click", updateGoal); // empties the bar
  updateGoal();
})();

// rain
(() => {
  const rainWindow = document.createElement("img");
  rainWindow.src = "art/windows/window-rain.gif";
  rainWindow.id = "rainWindow";
  rainWindow.alt = "rainy window";
  rainWindow.className = "decor";   // same setup as the other window
  rainWindow.style.left = "0px";
  rainWindow.style.top = "0px";
  rainWindow.style.height = "288px";
  windowImg.after(rainWindow);      // above the window, behind the furniture

  const rainSound = new Audio("art/music/rain.mp3");
  rainSound.loop = true;
  rainSound.volume = 0.4; // 0 to 1

  const button = document.createElement("button");
  button.type = "button";
  button.id = "rainButton";
  $("toggles").append(button);

  let raining = false;
  function setRain(on) {
    raining = on;
    rainWindow.style.display = on ? "" : "none";
    windowImg.style.display = on ? "none" : ""; // swap the windows
    button.textContent = on ? "Rain: on" : "Rain: off";
    if (on) rainSound.play().catch(() => {});
    else rainSound.pause();
  }

  button.onclick = () => setRain(!raining);
  setRain(false);
})();

// cute icons
(() => {
  const svg = shapes =>
    "data:image/svg+xml," + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ff9fbb" stroke="#6b3f4f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`);

  const icons = {
    // paper with a moon
    darkToggle: `<path fill="#fff" d="M5 2h10l4 4v16H5z"/><path d="M13 9a5 5 0 1 0 3 8 4 4 0 0 1-3-8z"/>`,
    // music note
    music: `<path fill="none" d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>`,
    // new page with a heart
    newPage: `<path fill="#fff" d="M5 2h10l4 4v16H5z"/><path d="M12 18l-4-4c-2-3 2-5 4-2 2-3 6-1 4 2z"/>`,
    // rain cloud
    rainButton: `<path d="M7 15a4 4 0 0 1 0-8 5 5 0 0 1 10 0 4 4 0 0 1 0 8z"/><path stroke="#5aa9d6" d="M8 18l-1 3M13 18l-1 3M18 18l-1 3"/>`,
    // paint roller
    wallShop: `<rect x="3" y="3" width="15" height="7" rx="2"/><path fill="none" d="M18 6h3v7h-9v3"/><rect x="10" y="16" width="4" height="6" rx="1"/>`,
    // cat face
    catShop: `<path d="M4 11V3l5 4h6l5-4v8c2 5-2 10-8 10S2 16 4 11z"/><path fill="none" d="M9 12v1M15 12v1M10 16l2 1 2-1"/>`,
    // bow
    shop: `<path d="M12 11C8 5 2 4 3 11s5 5 9 1c4 4 8 6 9-1s-5-6-9 0z"/><path fill="none" d="M11 14l-3 7M13 14l3 7"/><circle cx="12" cy="12" r="2.5"/>`,
    // potted plant
    decorShop: `<path fill="#a8d8a0" d="M12 13C5 13 4 8 4 6c6 0 8 3 8 7zM12 13c0-7 3-10 8-10 0 5-2 10-8 10z"/><path d="M6 13h12l-2 9H8z"/>`,
    // mouse
    miceShop: `<path fill="none" d="M18 17c5 0 4 5-1 4"/><path d="M3 18c1-8 16-10 16 0z"/><circle cx="11" cy="10" r="3.5"/><path d="M6 15v.5"/>`
  };

  const style = document.createElement("style");
  document.head.append(style);

  for (const [id, shapes] of Object.entries(icons)) {
    if (id.endsWith("hop")) { // dropdowns
      const img = new Image(22, 22);
      img.src = svg(shapes);
      img.alt = "";
      img.style.cssText = "vertical-align:middle; margin-right:6px";
      $(id).parentElement.querySelector("summary").prepend(img);
    } else { // buttons
      style.textContent += `#${id}::before { content:""; display:inline-block; width:22px; height:22px; margin-right:6px; vertical-align:middle; background:url("${svg(shapes)}") center/contain no-repeat; }`;
    }
  }
})();

// cute checkmark
(() => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path fill="#ff9fbb" stroke="#6b3f4f" stroke-width="1.6" d="M12 22C5 17 2 13 2 8.500C2 2 10 1 12 6c2-5 10-4 10 2.500C22 13 19 17 12 22z"/><path fill="none" stroke="#fff" stroke-width="2.8" d="M7.500 11.500l3 3 6-6"/></svg>`;

  const style = document.createElement("style");
  style.textContent = `.checked::before { content:""; display:inline-block; width:20px; height:20px; margin-right:6px; vertical-align:middle; background:url("data:image/svg+xml,${encodeURIComponent(svg)}") center/contain no-repeat; }`;
  document.head.append(style);

  function swapChecks() {
    document.querySelectorAll("button").forEach(button => {
      button.childNodes.forEach(node => {
        if (node.nodeType === 3 && /[✅✓✔]/.test(node.textContent)) {
          node.textContent = node.textContent.replace(/[✅✓✔]\uFE0F?\s*/g, "");
          button.classList.add("checked");
        }
      });
    });
  }

  // run again whenever a dropdown redraws
  new MutationObserver(swapChecks).observe(document.body, { childList:true, subtree:true });
  swapChecks();
})();

// cute side drawer
(() => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "purrBtn";
  btn.textContent = "☰";
  btn.setAttribute("aria-label", "Open shop");

  const drawer = document.createElement("aside");
  drawer.id = "purrDrawer";

  const sections = {
    "Room": ["wallShop", "decorShop", "miceShop"],
    "Cat": ["catShop", "shop"]
  };

  for (const [title, ids] of Object.entries(sections)) {
    const heading = document.createElement("h3");
    heading.textContent = title;
    drawer.append(heading);

    ids.forEach(id => {
      const menu = document.getElementById(id)?.closest(".menu");
      if (menu) drawer.append(menu);
      else console.warn("Drawer couldn't find:", id);
    });
  }

  document.body.append(btn, drawer);

  btn.onclick = () => {
    const open = drawer.classList.toggle("open");
    btn.textContent = open ? "✖" : "☰";
  };
})();