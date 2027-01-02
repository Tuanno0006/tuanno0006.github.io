// ===== 1. DỮ LIỆU =====
// gender và isNew là giá trị ví dụ, sửa theo ý bạn
const products = [
    { id: 1, name: "Sweater shirt", price: 895, category: "outerwear", gender: "women", isNew: false, image: "images/product1.jpg", colors: ["black", "beige"] },
    { id: 2, name: "Double-Faced Jacket", price: 695, category: "tailoring", gender: "men", isNew: false, image: "images/product2.jpg", colors: ["dark-gray", "black"] },
    { id: 3, name: "Silk Relaxed Shirt", price: 325, category: "shirts", gender: "women", isNew: true, image: "images/product3.jpg", colors: ["gray", "beige"] },
    { id: 4, name: "Lightweight Knit", price: 295, category: "knitwear", gender: "men", isNew: false, image: "images/product4.jpg", colors: ["beige", "gray"] },
    { id: 5, name: "Rick Owens shoes SSENSE", price: 2000, category: "footwear", gender: "unisex", isNew: true, image: "images/product5.jpg", colors: ["black", "white"] }
];
const SHIPPING_FEE = 20;   // phí ví dụ
const FREE_SHIP_OVER = 250;

// ===== 2. LƯU TRỮ VÀ TRẠNG THÁI =====
function load(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch (error) {
        return fallback;
    }
}

function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

let cart = load("cart", []);
let favorites = load("favorites", []);
let orders = load("orders", []);
let userName = load("userName", "");
let country = load("country", "United States");
let filter = { category: "all", gender: "all", onlyNew: false, query: "" };
let currentView = "";   // bảng bên phải đang hiện gì

// ===== 3. HÀM TIỆN ÍCH =====
function money(number) {
    return "$" + number.toFixed(2);
}

// Đổi ký tự đặc biệt để chữ người dùng gõ không bị hiểu là HTML
function escapeHtml(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function findProduct(id) {
    return products.find(function (p) { return p.id === id; });
}

function cartTotals() {
    const subtotal = cart.reduce(function (sum, id) { return sum + findProduct(id).price; }, 0);
    const shipping = subtotal === 0 || subtotal > FREE_SHIP_OVER ? 0 : SHIPPING_FEE;
    return { subtotal: subtotal, shipping: shipping, total: subtotal + shipping };
}

// ===== 4. PHẦN TỬ TRÊN TRANG =====
const productList = document.querySelector(".product-list");
const productSection = document.querySelector(".products-section");
const cartCount = document.querySelector(".cart-count");
const shipTo = document.querySelector(".shipping-location");
const categoryLinks = document.querySelectorAll(".category li a");

const panel = document.createElement("aside");
panel.className = "panel";
panel.hidden = true;
document.body.appendChild(panel);

// ===== 5. VẼ SẢN PHẨM =====
function matches(p) {
    return (filter.category === "all" || p.category === filter.category)
        && (filter.gender === "all" || p.gender === filter.gender || p.gender === "unisex")
        && (!filter.onlyNew || p.isNew)
        && p.name.toLowerCase().includes(filter.query);
}

function renderProducts() {
    const visible = products.filter(matches);

    categoryLinks.forEach(function (link) {
        link.classList.toggle("active", link.textContent.trim().toLowerCase() === filter.category);
    });

    if (visible.length === 0) {
        productList.innerHTML = "<p class='empty'>Không có sản phẩm phù hợp.</p>";
        return;
    }

    productList.innerHTML = visible.map(function (p) {
        const liked = favorites.includes(p.id);
        const dots = p.colors.map(function (c) { return `<span class="color ${c}"></span>`; }).join("");
        return `
            <article class="product-card">
                <div class="product-image">
                    <img src="${p.image}" alt="${p.name}">
                    <button class="favorite" data-action="favorite" data-id="${p.id}" aria-label="Yêu thích">${liked ? "♥" : "♡"}</button>
                </div>
                <h3>${p.name}</h3>
                <p class="price">${money(p.price)}</p>
                <div class="colors">${dots}</div>
                <button class="add-to-bag" data-action="add" data-id="${p.id}">THÊM VÀO GIỎ</button>
            </article>`;
    }).join("");
}

function showProducts(changes) {
    // bắt đầu từ bộ lọc rỗng rồi ghi đè phần cần đổi
    filter = Object.assign({ category: "all", gender: "all", onlyNew: false, query: "" }, changes);
    renderProducts();
    productSection.scrollIntoView({ behavior: "smooth" });
}

// ===== 6. VẼ BẢNG BÊN PHẢI =====
const views = {
    cart: function () {
        const rows = products.map(function (p) {
            const quantity = cart.filter(function (id) { return id === p.id; }).length;
            if (quantity === 0) return "";
            return `<li><span>${p.name} × ${quantity}</span>
                <span><button data-action="remove" data-id="${p.id}">−</button>
                <button data-action="add" data-id="${p.id}">+</button></span></li>`;
        }).join("");
        const t = cartTotals();
        return `<h2>Giỏ hàng</h2>
            <ul>${rows || "<li>Giỏ hàng đang trống.</li>"}</ul>
            <p>Tạm tính: ${money(t.subtotal)}</p>
            <p>Phí giao đến ${country}: ${money(t.shipping)}</p>
            <p><strong>Tổng: ${money(t.total)}</strong></p>
            ${cart.length ? '<button data-action="open" data-view="checkout">Đặt hàng</button>' : ""}`;
    },
    checkout: function () {
        return `<h2>Đặt hàng (bản demo)</h2>
            <p>Không thu tiền, đơn chỉ lưu trên trình duyệt này.</p>
            <form class="order-form">
                <label>Họ tên <input name="name" required value="${escapeHtml(userName)}"></label>
                <label>Địa chỉ <input name="address" required></label>
                <button>Xác nhận ${money(cartTotals().total)}</button>
            </form>`;
    },
    done: function () {
        return "<h2>Đã ghi nhận đơn demo</h2><p>Xem lại trong mục Tài khoản.</p>";
    },
    search: function () {
        return `<h2>Tìm kiếm</h2><input class="search-input" placeholder="Tên sản phẩm..." value="${escapeHtml(filter.query)}">`;
    },
    account: function () {
        const liked = favorites.map(function (id) { return `<li>${findProduct(id).name}</li>`; }).join("");
        const history = orders.map(function (o) { return `<li><span>${o.date}</span><span>${money(o.total)}</span></li>`; }).join("");
        return `<h2>${userName ? "Xin chào, " + escapeHtml(userName) : "Tài khoản"}</h2>
            <form class="name-form"><label>Tên hiển thị <input name="name" value="${escapeHtml(userName)}"></label><button>Lưu</button></form>
            <h3>Đã thích</h3><ul>${liked || "<li>Chưa có.</li>"}</ul>
            <h3>Đơn đã đặt</h3><ul>${history || "<li>Chưa có.</li>"}</ul>`;
    },
    country: function () {
        const buttons = ["United States", "Vietnam", "Japan"].map(function (name) {
            return `<button data-action="country" data-name="${name}">${name}</button>`;
        }).join(" ");
        return `<h2>Giao hàng đến</h2>${buttons}`;
    },
    collections: function () {
        return `<h2>Bộ sưu tập</h2><p>Spring / Summer: các thiết kế cơ bản, dễ phối.</p>
            <button data-action="all">Xem sản phẩm</button>`;
    },
    journal: function () {
        return "<h2>Journal</h2><p>Gợi ý phối đồ: giữ tối đa ba màu trong một bộ.</p>";
    }
};

function renderPanel() {
    panel.innerHTML = '<button class="close" data-action="close">Đóng ✕</button>' + views[currentView]();
}

function openPanel(view) {
    currentView = view;
    renderPanel();
    panel.hidden = false;
}

// Vẽ lại những chỗ phụ thuộc vào dữ liệu
function refresh() {
    cartCount.textContent = cart.length;
    shipTo.textContent = "Ship to: " + country + "⌄";
    renderProducts();
    if (!panel.hidden) renderPanel();
}

// ===== 7. HÀNH ĐỘNG =====
const actions = {
    add: function (button) {
        cart.push(Number(button.dataset.id));
        save("cart", cart);
    },
    remove: function (button) {
        const index = cart.indexOf(Number(button.dataset.id));
        if (index !== -1) cart.splice(index, 1);
        save("cart", cart);
    },
    favorite: function (button) {
        const id = Number(button.dataset.id);
        if (favorites.includes(id)) {
            favorites = favorites.filter(function (item) { return item !== id; });
        } else {
            favorites.push(id);
        }
        save("favorites", favorites);
    },
    country: function (button) {
        country = button.dataset.name;
        save("country", country);
    },
    open: function (button) { openPanel(button.dataset.view); },
    close: function () { panel.hidden = true; },
    all: function () { panel.hidden = true; showProducts({}); }
};

// ===== 8. SỰ KIỆN =====
// Một trình nghe cho mọi nút có data-action
document.addEventListener("click", function (event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    actions[button.dataset.action](button);
    refresh();
});

function onClick(element, handler) {
    element.addEventListener("click", function (event) {
        event.preventDefault();
        handler();
    });
}

const menu = {
    "NEW IN": function () { showProducts({ onlyNew: true }); },
    "WOMEN": function () { showProducts({ gender: "women" }); },
    "MEN": function () { showProducts({ gender: "men" }); },
    "ACCESSORIES": function () { showProducts({ category: "accessories" }); },
    "COLLECTIONS": function () { openPanel("collections"); },
    "JOURNAL": function () { openPanel("journal"); }
};

document.querySelectorAll(".menu a").forEach(function (link) {
    onClick(link, menu[link.textContent.trim()]);
});

categoryLinks.forEach(function (link) {
    onClick(link, function () { showProducts({ category: link.textContent.trim().toLowerCase() }); });
});

onClick(document.querySelector(".view-all"), function () { showProducts({}); });
onClick(document.querySelector(".btn-dark"), menu.WOMEN);
onClick(document.querySelector(".btn-light"), menu.MEN);
onClick(document.querySelector('[aria-label="Search"]'), function () { openPanel("search"); });
onClick(document.querySelector('[aria-label="Account"]'), function () { openPanel("account"); });
onClick(document.querySelector(".bag"), function () { openPanel("cart"); });
onClick(shipTo, function () { openPanel("country"); });

panel.addEventListener("input", function (event) {
    if (event.target.classList.contains("search-input")) {
        filter.query = event.target.value.trim().toLowerCase();
        renderProducts();
    }
});

panel.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = new FormData(event.target);
    userName = data.get("name").trim();
    save("userName", userName);

    if (event.target.classList.contains("order-form") && cart.length > 0) {
        orders.push({ date: new Date().toLocaleDateString("vi-VN"), total: cartTotals().total, items: cart });
        save("orders", orders);
        cart = [];
        save("cart", cart);
        currentView = "done";
    }
    refresh();
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") panel.hidden = true;
});

// ===== 9. KHỞI ĐỘNG =====
refresh();
