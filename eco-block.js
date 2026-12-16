/* ============================================================
   Eco Block page — scoped behaviour.
   Loaded only on eco-block.html (after index.js). Does not touch
   any selector used by other pages.
   ============================================================ */

/* ---------- 1. Configurable pricing (placeholder) ----------
   No real prices are hardcoded into the markup. Fill in NGN
   amounts per block here once pricing is confirmed, and the
   relevant card on the page will update automatically. Leaving a
   value as null keeps the card showing "Contact us for current
   pricing" rather than a fabricated figure. */
const ECO_BLOCK_PRICES = {
  "4inch": null,
  "6inch": null,
  "9inch": null,
};

/* ---------- 2. Configurable block-face dimensions for the calculator ----------
   These are NOT confirmed Leemtech engineering dimensions — they
   are standard nominal block-face sizes used only to produce an
   estimate, and are clearly labelled as such on the page. Replace
   with Leemtech's actual confirmed face dimensions when available. */
const ECO_BLOCK_DIMENSIONS_M = {
  4: { length: 0.45, height: 0.225 }, // nominal face incl. mortar joint
  6: { length: 0.45, height: 0.225 },
  9: { length: 0.45, height: 0.225 },
};

/* ---------- 3. Quality assurance documents ----------
   Add { title, href } once a real lab report / data sheet /
   certification exists. Until then the item stays listed as
   "Document pending" with its download control disabled — nothing
   here is fabricated. */
const ECO_QA_DOCUMENTS = [
  { title: "Compressive Strength Test Report", href: null },
  { title: "Block Density Data Sheet", href: null },
  { title: "Water Absorption Test Report", href: null },
  { title: "Thermal Conductivity Data Sheet", href: null },
];

document.addEventListener("DOMContentLoaded", () => {
  initEcoPrices();
  initEcoStatsCounter();
  initEcoQaDocs();
  initEcoCalculator();
  initEcoQuoteForm();
});

/* ---------- Prices ---------- */
function initEcoPrices() {
  document.querySelectorAll("[data-price-key]").forEach((el) => {
    const key = el.getAttribute("data-price-key");
    const value = ECO_BLOCK_PRICES[key];
    if (value) {
      el.textContent = `₦${Number(value).toLocaleString()} per block`;
    }
  });
}

/* ---------- Animated statistics ---------- */
function initEcoStatsCounter() {
  const statEls = document.querySelectorAll("[data-count-to]");
  if (!statEls.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const animate = (el) => {
    const target = parseFloat(el.getAttribute("data-count-to"));
    const suffix = el.getAttribute("data-suffix") || "";
    const isDecimal = String(target).includes(".");

    if (reduceMotion) {
      el.textContent = `${target}${suffix}`;
      return;
    }

    const duration = 1200;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const current = target * progress;
      el.textContent = `${isDecimal ? current.toFixed(1) : Math.round(current)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );

  statEls.forEach((el) => observer.observe(el));
}

/* ---------- Quality assurance documents list ---------- */
function initEcoQaDocs() {
  const container = document.getElementById("ecoQaDocs");
  if (!container) return;

  container.innerHTML = ECO_QA_DOCUMENTS.map((doc) => {
    const ready = Boolean(doc.href);
    return `
      <div class="fq_div">
        <div class="eco-qa-doc" style="padding:18px 0;border-bottom:1px solid rgba(34,38,43,0.15);">
          <span>${doc.title}${ready ? "" : " <em style='color:#5a6472;font-style:normal;'>— Document pending</em>"}</span>
          ${
            ready
              ? `<a class="eco-bth eco-bth--steel" href="${doc.href}" target="_blank" rel="noopener">Download</a>`
              : `<button class="eco-bth eco-bth--steel" disabled>Download</button>`
          }
        </div>
      </div>
    `;
  }).join("");
}

/* ---------- Block quantity calculator ---------- */
function initEcoCalculator() {
  const form = document.getElementById("ecoCalcForm");
  if (!form) return;

  const whatsappBtn = document.getElementById("calcWhatsappBtn");
  let lastCalc = null;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const length = parseFloat(document.getElementById("calcLength").value) || 0;
    const height = parseFloat(document.getElementById("calcHeight").value) || 0;
    const openings = parseFloat(document.getElementById("calcOpenings").value) || 0;
    const wastagePct = parseFloat(document.getElementById("calcWastage").value) || 0;
    const size = document.getElementById("calcSize").value;

    if (length <= 0 || height <= 0) {
      showPopup("⚠️ Please enter a wall length and height greater than zero.");
      return;
    }

    const totalArea = length * height;
    const netArea = Math.max(totalArea - openings, 0);

    const dims = ECO_BLOCK_DIMENSIONS_M[size];
    const blockFaceArea = dims.length * dims.height;
    const baseBlocks = Math.ceil(netArea / blockFaceArea);
    const wastageBlocks = Math.ceil(baseBlocks * (wastagePct / 100));
    const totalBlocks = baseBlocks + wastageBlocks;

    document.getElementById("calcTotalArea").textContent = `${totalArea.toFixed(2)} m²`;
    document.getElementById("calcNetArea").textContent = `${netArea.toFixed(2)} m²`;
    document.getElementById("calcBaseBlocks").textContent = baseBlocks.toLocaleString();
    document.getElementById("calcWastageBlocks").textContent = `+${wastageBlocks.toLocaleString()}`;
    document.getElementById("calcTotalBlocks").textContent = totalBlocks.toLocaleString();

    lastCalc = { length, height, openings, wastagePct, size, totalArea, netArea, baseBlocks, wastageBlocks, totalBlocks };

    whatsappBtn.disabled = false;
  });

  whatsappBtn.addEventListener("click", () => {
    if (!lastCalc) return;
    const msg =
      `Hello Leemtech, I'd like a quote for Eco-LW blocks.%0A%0A` +
      `Wall length: ${lastCalc.length} m%0A` +
      `Wall height: ${lastCalc.height} m%0A` +
      `Openings: ${lastCalc.openings} m²%0A` +
      `Block size: ${lastCalc.size}-inch%0A` +
      `Wastage allowance: ${lastCalc.wastagePct}%25%0A` +
      `Net wall area: ${lastCalc.netArea.toFixed(2)} m²%0A` +
      `Estimated total blocks: ${lastCalc.totalBlocks}%0A%0A` +
      `(Estimate only — please confirm against project specifications.)`;
    window.open(`https://wa.me/2348038527762?text=${msg}`, "_blank");
  });

  // Pre-fill the "Request a Quote" button on each size card with the
  // currently selected calculator size, so clicking through feels connected.
  document.querySelectorAll("[data-quote-size]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sizeSelect = document.getElementById("qSize");
      const requested = btn.getAttribute("data-quote-size");
      if (sizeSelect) {
        [...sizeSelect.options].forEach((opt) => {
          if (opt.value === requested) sizeSelect.value = requested;
        });
      }
    });
  });
}

/* ---------- Request a quote form ---------- */
function initEcoQuoteForm() {
  const form = document.getElementById("ecoQuoteForm");
  if (!form) return;

  const confirmBox = document.getElementById("qConfirm");
  const submitBtn = document.getElementById("qSubmitBtn");
  const whatsappBtn = document.getElementById("qWhatsappBtn");

  function readFields() {
    return {
      name: document.getElementById("qFullName").value.trim(),
      phone: document.getElementById("qPhone").value.trim(),
      email: document.getElementById("qEmail").value.trim(),
      company: document.getElementById("qCompany").value.trim(),
      location: document.getElementById("qLocation").value.trim(),
      size: document.getElementById("qSize").value,
      quantity: document.getElementById("qQuantity").value.trim(),
      info: document.getElementById("qInfo").value.trim(),
    };
  }

  function validate(f) {
    return f.name && f.phone && f.email && f.location;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = readFields();

    if (!validate(f)) {
      showPopup("⚠️ Please fill in your name, phone, email and project location.");
      return;
    }

    const message =
      `Eco Block quote request\n\n` +
      `Phone: ${f.phone}\n` +
      `Company: ${f.company || "—"}\n` +
      `Project location: ${f.location}\n` +
      `Preferred block size: ${f.size}\n` +
      `Estimated quantity: ${f.quantity || "—"}\n\n` +
      `Additional information:\n${f.info || "—"}`;

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";

    emailjs
      .send("service_2tq5gqe", "template_ltt1edt", {
        from_name: f.name,
        from_email: f.email,
        subject: "Eco Block Quote Request",
        message: message,
      })
      .then(() => {
        confirmBox.textContent = "Thanks — your quote request has been sent. Our team will reach out shortly.";
        confirmBox.classList.add("is-visible");
        form.reset();
      })
      .catch((error) => {
        console.error("EmailJS Error:", error);
        showPopup("❌ Something went wrong sending your request. Please try the WhatsApp option below, or call us directly.");
      })
      .finally(() => {
        submitBtn.disabled = false;
        submitBtn.textContent = "Get My Eco Block Quotation";
      });
  });

  whatsappBtn.addEventListener("click", () => {
    const f = readFields();
    if (!validate(f)) {
      showPopup("⚠️ Please fill in your name, phone, email and project location before sending via WhatsApp.");
      return;
    }
    const msg =
      `Hello Leemtech, I'd like a quote for Eco-LW blocks.%0A%0A` +
      `Name: ${encodeURIComponent(f.name)}%0A` +
      `Phone: ${encodeURIComponent(f.phone)}%0A` +
      `Email: ${encodeURIComponent(f.email)}%0A` +
      `Company: ${encodeURIComponent(f.company || "—")}%0A` +
      `Project location: ${encodeURIComponent(f.location)}%0A` +
      `Preferred size: ${encodeURIComponent(f.size)}%0A` +
      `Estimated quantity: ${encodeURIComponent(f.quantity || "—")}%0A` +
      `Additional info: ${encodeURIComponent(f.info || "—")}`;
    window.open(`https://wa.me/2348038527762?text=${msg}`, "_blank");
  });
}