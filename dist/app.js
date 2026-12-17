const paths = {
  search: "M16 16l6 6 M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10",
  heart: "M12 21L3 12C-2 5 7 0 12 6C17 0 26 5 21 12Z",
  bag: "M4 7H20L21 22H3Z M8 9V6A4 4 0 0 1 16 6V9",
};
const icon = (k) => `<svg viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
const key = "forma-" + backend;
const state = JSON.parse(localStorage.getItem(key)) || {
  cart: {},
  likes: [],
  orders: [],
  stock: {},
};
const { cart, likes } = state;
const money = (n) => "₹" + n.toLocaleString("en-IN");
let products = [],
  category = "All";
const sortMenu = document.querySelector("#sort");
const stock = (id) => state.stock[id] ?? 25;
const ids = () => Object.keys(cart).map(Number);
const total = () =>
  ids().reduce((sum, id) => sum + products[id].price * cart[id], 0);
async function refresh() {
  if (backend) {
    const res = await fetch("/api/stock");
    if (!res.ok) throw Error();
    state.stock = await res.json();
  }
}
async function init() {
  try {
    products = await (await fetch("products.json")).json();
    await refresh();
    render();
  } catch {
    grid.textContent = "Store unavailable. Please reload.";
  }
}
function render() {
  localStorage.setItem(key, JSON.stringify(state));
  count.textContent = Object.values(cart).reduce((a, b) => a + b, 0);
  tabs.innerHTML = ["All", ...new Set(products.map((p) => p.type))]
    .map(
      (t) =>
        `<button class="${category === t ? "active" : ""}" onclick="category='${t}';render()">${t}</button>`,
    )
    .join("");
  const list = products.filter(
    (p) => category === "All" || p.type === category,
  );
  if (sortMenu.selectedIndex)
    list.sort(
      (a, b) => (a.price - b.price) * (sortMenu.selectedIndex === 1 ? 1 : -1),
    );
  grid.innerHTML = list
    .map(
      ({ id, name, type, color, price }) => `<div class="card">
 <button class="photo" onclick="detail(${id})"><img src="${id}.png" alt="${name}"></button>
 <button aria-label="Save ${name}" aria-pressed="${likes.includes(id)}" class="heart ${likes.includes(id) ? "liked" : ""}" onclick="like(${id})">${icon("heart")}</button>
 <div class="row"><div><h3><button onclick="detail(${id})">${name}</button></h3><p>${type} · ${color}</p><strong>${money(price)}</strong></div>${addButton(id)}</div></div>`,
    )
    .join("");
}
sortMenu.onchange = render;
function addButton(id) {
  return stock(id)
    ? `<button class="plus" aria-label="Add ${products[id].name}" onclick="add(${id})">+</button>`
    : "Sold out";
}
function show(html) {
  content.innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
panel.onclick = (e) => {
  if (e.target === panel) panel.close();
};
function detail(id) {
  const p = products[id];
  show(
    `<div class="photo"><img src="${id}.png" alt="${p.name}"></div><h2>${p.name}</h2><p>${p.type} · ${p.color}<br>${p.spec}</p><div class="row"><strong>${money(p.price)}</strong><button class="outline" onclick="like(${id});detail(${id})">${likes.includes(id) ? "Unsave" : "Save"}</button></div><button class="dark" ${stock(id) ? "" : "disabled"} onclick="add(${id})">${stock(id) ? "Add to bag" : "Sold out"}</button>`,
  );
}
function like(id) {
  if (likes.includes(id)) likes.splice(likes.indexOf(id), 1);
  else likes.push(id);
  render();
}
function line(id, actions) {
  const p = products[id];
  return `<div class="row line"><button onclick="detail(${id})"><img src="${id}.png" alt="${p.name}"></button><strong>${p.name}<br><span>${money(p.price)}</span></strong>${actions}</div>`;
}
function saved() {
  show(
    "<h2>Wishlist</h2>" +
      (likes
        .map((id) =>
          line(
            id,
            `<button aria-label="Remove" onclick="like(${id});saved()">×</button>` +
              addButton(id),
          ),
        )
        .join("") || "Tap a heart to save a speaker."),
  );
}
function searchPanel() {
  show(
    '<h2>Search</h2><input id="query" type="search" placeholder="Name, finish or feature"><div id="results"></div>',
  );
  query.oninput = () =>
    (results.innerHTML =
      products
        .filter((p) =>
          Object.values(p)
            .join(" ")
            .toLowerCase()
            .includes(query.value.toLowerCase().trim()),
        )
        .map((p) => line(p.id, addButton(p.id)))
        .join("") || "<p>No speakers found.</p>");
  query.oninput();
  query.focus();
}
function add(id, n = 1) {
  const q = (cart[id] || 0) + n;
  if (n > 0 && q > Math.min(stock(id), 10))
    return bag("Quantity limit reached.");
  if (q) cart[id] = q;
  else delete cart[id];
  render();
  bag();
}
function bag(msg = "") {
  show(
    "<h2>Shopping bag</h2>" +
      (ids().length
        ? ids()
            .map((id) =>
              line(
                id,
                `<button aria-label="Decrease" onclick="add(${id},-1)">−</button>${cart[id]}<button aria-label="Increase" onclick="add(${id})">+</button>`,
              ),
            )
            .join("") +
          `<p>${msg}</p><div class="row">Subtotal <strong>${money(total())}</strong></div><button class="dark" onclick="checkout()">Checkout →</button>`
        : "Your bag is empty."),
  );
}
function checkout() {
  show(
    `<h2>Checkout</h2><p>Demo only. Use fictional details. No payment will be taken.</p><form id="purchase"><label>Email<input name="email" type="email" required maxlength="254" placeholder="demo@example.com"></label><p><label>Delivery address<textarea name="address" required minlength="8" maxlength="500" placeholder="Street, city and PIN code"></textarea></label></p><p>Standard delivery · Free</p><button class="dark">Place demo order · ${money(total())}</button><p role="alert" id="error"></p></form>`,
  );
  purchase.onsubmit = submitOrder;
}
async function submitOrder(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  if (data.address.trim().length < 8) {
    error.textContent = "Enter a full address.";
    return;
  }
  const btn = form.querySelector("button");
  btn.disabled = true;
  const items = { ...cart };
  let receipt;
  try {
    if (backend) {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, items }),
      });
      if (res.status === 409) {
        await refresh();
        render();
        return bag("Stock changed. Reduce quantities to continue.");
      }
      if (!res.ok) throw Error();
      receipt = await res.json();
    } else receipt = { id: crypto.randomUUID(), total: total() };
  } catch {
    btn.disabled = false;
    form.querySelector("[role=alert]").textContent =
      "Order could not be confirmed. Check your details and connection.";
    return;
  }
  for (const id of ids()) {
    state.stock[id] = stock(id) - cart[id];
    delete cart[id];
  }
  state.orders.unshift({
    ...receipt,
    items,
    date: new Date().toLocaleDateString("en-IN"),
  });
  render();
  orders(true);
}
function orders(done = false) {
  show(
    "<h2>" +
      (done ? "Order confirmed" : "Orders") +
      "</h2><p>Demo orders on this browser</p>" +
      (state.orders
        .map(
          (o) =>
            `<hr><p>#${o.id.slice(0, 8)} · ${o.date}</p>${Object.entries(
              o.items,
            )
              .map(([id, q]) => products[id].name + " × " + q)
              .join("<br>")}<p>Total ${money(o.total)}</p>`,
        )
        .join("") || "No orders yet."),
  );
}
init();
