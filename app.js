/* Latte Coffee — editable menu with localStorage (PIN protected) */
(() => {
  const PIN = "latte112233"; // Admin PIN
  const CATS = ["hot","cold","milkshake","boba","refresher","frappe","sugar-free","shisha"];

  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  const aboutTextEl = $("#aboutText");
  const categoryChipsEl = $("#categoryChips");
  const gridEl = $("#itemGrid");
  const loginModal = $("#loginModal");
  const settingsModal = $("#settingsModal");
  const settingsOpen = $("#settingsOpen");
  const pinInput = $("#pinInput");
  const aboutInput = $("#aboutInput");
  const resetAbout = $("#resetAbout");
  const saveAbout = $("#saveAbout");
  const itemCategory = $("#itemCategory");
  const itemName = $("#itemName");
  const itemPrice = $("#itemPrice");
  const itemImage = $("#itemImage");
  const addItemBtn = $("#addItemBtn");
  const editableList = $("#editableList");
  const tabBtns = $$(".tabBtn");
  const exportBtn = $("#exportBtn");
  const importBtn = $("#importBtn");
  const importFile = $("#importFile");

  // ------------ Storage helpers
  const LS_KEY = "latteMenuData_v1";
  const defaultData = {
    about: aboutTextEl.textContent.trim(),
    items: [
      // Some starters
      {id: id(), name:"Espresso", price:2.5, cat:"hot", img:"assets/placeholder.svg"},
      {id: id(), name:"Cappuccino", price:3.5, cat:"hot", img:"assets/placeholder.svg"},
      {id: id(), name:"Iced Latte", price:4.0, cat:"cold", img:"assets/placeholder.svg"},
      {id: id(), name:"Strawberry Milkshake", price:5.0, cat:"milkshake", img:"assets/placeholder.svg"},
      {id: id(), name:"Brown Sugar Boba", price:4.5, cat:"boba", img:"assets/placeholder.svg"},
      {id: id(), name:"Lemon Mint Refresher", price:3.8, cat:"refresher", img:"assets/placeholder.svg"},
      {id: id(), name:"Caramel Frappe", price:4.2, cat:"frappe", img:"assets/placeholder.svg"},
      {id: id(), name:"Sugar-free Americano", price:3.0, cat:"sugar-free", img:"assets/placeholder.svg"},
      {id: id(), name:"Apple Shisha", price:7.0, cat:"shisha", img:"assets/placeholder.svg"},
    ]
  };

  function id(){ return "i" + Math.random().toString(36).slice(2,9); }
  function load(){ try { return JSON.parse(localStorage.getItem(LS_KEY)) || defaultData; } catch { return defaultData; } }
  function save(data){ localStorage.setItem(LS_KEY, JSON.stringify(data)); }

  let state = load();
  // Apply stored about text
  aboutTextEl.textContent = state.about;

  // ------------ Categories (chips + select)
  function human(cat){
    return cat.replace("-", " ").replace(/\w/g, c=>c.toUpperCase());
  }
  function renderChips(active=CATS[0]){
    categoryChipsEl.innerHTML = "";
    CATS.forEach(c => {
      const chip = document.createElement("button");
      chip.className = "chip" + (c===active ? " active": "");
      chip.textContent = human(c);
      chip.addEventListener("click", () => {
        $$(".chip", categoryChipsEl).forEach(x => x.classList.remove("active"));
        chip.classList.add("active");
        renderGrid(c);
      });
      categoryChipsEl.appendChild(chip);
    });
  }

  function renderGrid(cat){
    const items = state.items.filter(i => i.cat === cat);
    gridEl.innerHTML = "";
    if(items.length === 0){
      gridEl.innerHTML = `<div class="card" style="grid-column:1/-1">No items in ${human(cat)} yet.</div>`;
      return;
    }
    for(const item of items){
      const card = document.createElement("div");
      card.className = "item";
      card.innerHTML = \`
        <img src="\${item.img}" alt="\${item.name} image">
        <div style="flex:1">
          <h4>\${item.name}</h4>
          <div class="row"><span class="price">\${formatPrice(item.price)}</span></div>
          <div class="row" style="margin-top:6px">
            <button class="miniBtn edit" data-id="\${item.id}">Edit</button>
            <button class="miniBtn delete" data-id="\${item.id}">Delete</button>
          </div>
        </div>\`;
      gridEl.appendChild(card);
    }
    // Bind edit/delete
    $$(".miniBtn.edit", gridEl).forEach(btn => btn.addEventListener("click", onEditItem));
    $$(".miniBtn.delete", gridEl).forEach(btn => btn.addEventListener("click", onDeleteItem));
  }

  function formatPrice(p){
    const n = Number(p);
    return (isNaN(n) ? "-" : n.toFixed(1)) + " $";
  }

  // ------------ Settings access
  settingsOpen.addEventListener("click", (e) => {
    e.preventDefault();
    pinInput.value = "";
    loginModal.showModal();
    setTimeout(()=>pinInput.focus(), 0);
  });

  $("#loginBtn").addEventListener("click", (e) => {
    e.preventDefault();
    if(pinInput.value === PIN){
      loginModal.close();
      openSettings();
    }else{
      pinInput.setCustomValidity("Wrong PIN");
      pinInput.reportValidity();
      setTimeout(()=>pinInput.setCustomValidity(""), 800);
    }
  });

  function openSettings(){
    // Prep tabs
    tabBtns.forEach(b=>b.classList.remove("active"));
    tabBtns[0].classList.add("active");
    $("#aboutTab").classList.remove("hidden");
    $("#itemsTab").classList.add("hidden");
    $("#backupTab").classList.add("hidden");

    // Fill about
    aboutInput.value = state.about;
    // Fill categories in select
    itemCategory.innerHTML = CATS.map(c=>\`<option value="\${c}">\${human(c)}</option>\`).join("");
    // Render editable list
    renderEditableList();
    settingsModal.showModal();
  }

  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      tabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      $("#aboutTab").classList.toggle("hidden", btn.dataset.tab !== "aboutTab");
      $("#itemsTab").classList.toggle("hidden", btn.dataset.tab !== "itemsTab");
      $("#backupTab").classList.toggle("hidden", btn.dataset.tab !== "backupTab");
    });
  });

  // ------------ About editing
  resetAbout.addEventListener("click", () => {
    aboutInput.value = defaultData.about;
  });
  saveAbout.addEventListener("click", () => {
    state.about = aboutInput.value.trim();
    save(state);
    aboutTextEl.textContent = state.about;
  });

  // ------------ Items editing
  let editingId = null;

  function onEditItem(e){
    const id = e.currentTarget.dataset.id;
    const itm = state.items.find(x => x.id === id);
    if(!itm) return;
    editingId = id;
    itemCategory.value = itm.cat;
    itemName.value = itm.name;
    itemPrice.value = itm.price;
    itemImage.value = ""; // keep previous unless new uploaded
    // Switch to Items tab if not visible
    const itemsTabBtn = tabBtns.find(b => b.dataset.tab === "itemsTab");
    itemsTabBtn.click();
    settingsModal.scrollTop = 0;
  }

  function onDeleteItem(e){
    const id = e.currentTarget.dataset.id;
    state.items = state.items.filter(x => x.id !== id);
    save(state);
    // Refresh both grid and editable list keeping active category
    const activeChip = $(".chip.active");
    const activeCat = activeChip ? CATS.find(c => human(c) === activeChip.textContent) : CATS[0];
    renderGrid(activeCat);
    renderEditableList();
  }

  addItemBtn.addEventListener("click", async () => {
    const cat = itemCategory.value;
    const name = itemName.value.trim();
    const price = parseFloat(itemPrice.value);
    if(!name || isNaN(price)){
      alert("Please enter a name and a price.");
      return;
    }
    let imgData = null;
    if(itemImage.files && itemImage.files[0]){
      imgData = await fileToDataURL(itemImage.files[0]);
    }

    if(editingId){
      const idx = state.items.findIndex(x => x.id === editingId);
      if(idx !== -1){
        state.items[idx].name = name;
        state.items[idx].price = price;
        state.items[idx].cat = cat;
        if(imgData) state.items[idx].img = imgData;
      }
      editingId = null;
    }else{
      state.items.push({id:id(), name, price, cat, img: imgData || "assets/placeholder.svg"});
    }
    save(state);
    // refresh
    const activeChip = $(".chip.active");
    const activeCat = activeChip ? CATS.find(c => human(c) === activeChip.textContent) : CATS[0];
    renderGrid(activeCat);
    renderEditableList();
    // clear form
    itemName.value = ""; itemPrice.value = ""; itemImage.value = "";
  });

  function renderEditableList(){
    editableList.innerHTML = "";
    const byCat = {};
    for(const c of CATS) byCat[c] = [];
    for(const i of state.items) byCat[i.cat]?.push(i);
    for(const c of CATS){
      const group = document.createElement("div");
      group.className = "card";
      group.innerHTML = \`<h4 style="margin:0 0 8px 0">\${human(c)}</h4>\`;
      const wrap = document.createElement("div");
      wrap.className = "list";
      for(const itm of byCat[c]){
        const row = document.createElement("div");
        row.className = "item";
        row.innerHTML = \`
          <img src="\${itm.img}" alt="" />
          <div style="flex:1">
            <strong>\${itm.name}</strong><div class="price">\${formatPrice(itm.price)}</div>
            <div class="row" style="margin-top:6px">
              <button class="miniBtn edit" data-id="\${itm.id}">Edit</button>
              <button class="miniBtn delete" data-id="\${itm.id}">Delete</button>
            </div>
          </div>\`;
        wrap.appendChild(row);
      }
      group.appendChild(wrap);
      editableList.appendChild(group);
    }
    $$(".miniBtn.edit", editableList).forEach(btn => btn.addEventListener("click", onEditItem));
    $$(".miniBtn.delete", editableList).forEach(btn => btn.addEventListener("click", onDeleteItem));
  }

  // ------------ Backup/restore
  exportBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "latte-menu-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  importBtn.addEventListener("click", async () => {
    const file = importFile.files?.[0];
    if(!file){ alert("Choose a JSON file first."); return; }
    const text = await file.text();
    try{
      const data = JSON.parse(text);
      if(!data.items || !Array.isArray(data.items)) throw new Error("Bad format");
      state = data;
      save(state);
      // refresh UI
      const activeChip = $(".chip.active");
      const activeCat = activeChip ? CATS.find(c => human(c) === activeChip.textContent) : CATS[0];
      renderGrid(activeCat);
      renderEditableList();
      aboutTextEl.textContent = state.about;
      alert("Imported successfully.");
    }catch(err){
      alert("Import failed: " + err.message);
    }
  });

  // ------------ Utils
  function fileToDataURL(file){
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // ------------ Init UI
  // Build chips and initial grid
  renderChips(CATS[0]);
  renderGrid(CATS[0]);
})();
