
const $ = id => document.getElementById(id);

const modules = [
  {
    id: "profile",
    name: "Profile UPA",
    desc: "Identitas dan profil UPA",
    type: "single",
    fields: [
      ["Nama UPA","text"],
      ["Jenjang","text"],
      ["DPC","text"],
      ["Pembimbing","text"],
      ["Anggota","number"],
      ["Struktur - Pembimbing","text"],
      ["Struktur - Ketua Kelas/Amin","text"],
      ["Struktur - Bendahara","text"],
      ["Struktur - A'iliyah","text"],
      ["Struktur - Tarbawi","text"],
      ["Struktur - Da'awi","text"],
      ["Struktur - Jasadi","text"],
      ["VISI UPA","textarea"],
      ["MISI UPA","textarea"],
      ["Alamat Sekretariat","textarea"],
      ["Catatan","textarea"]
    ]
  },
  {
    id: "anggota",
    name: "Anggota",
    desc: "Data anggota UPA",
    fields: [
      ["Nama","text"],
      ["No. Hp","tel"],
      ["Alamat","textarea"],
      ["Kelurahan","text"],
      ["Kecamatan","text"],
      ["Suami/Istri/jenjang","text"],
      ["Anak","text"],
      ["Tanggal Pelantikan (jenjang terakhir)","date"],
      ["Pendidikan","text"],
      ["Gol Darah","text"],
      ["Amanah (struktur/wajihah)","text"],
      ["Pekerjaan","text"]
    ]
  },
  {
    id: "rekrutmen",
    name: "Rekrutmen",
    desc: "Rencana dan target rekrutmen tahun 2027",
    fields: [
      ["Nama Calon Anggota","text"],
      ["Usia","number"],
      ["Alamat","textarea"]
    ]
  },
  {
    id: "program",
    name: "Program 2027",
    desc: "Program UPA tahun 2027",
    fields: [
      ["Nama Program","text"],
      ["Target Program","text"],
      ["Sasaran Program","text"],
      ["Bentuk Kegiatan","textarea"],
      ["Waktu Pelaksanaan","text"],
      ["Out Come","textarea"],
      ["PIC","text"]
    ]
  },
  {
    id: "muayyid",
    name: "Binaan Muayyid",
    desc: "Data binaan UPA Muayyid",
    fields: [
      ["Murabbi","text"],
      ["Nama","text"],
      ["No. Hp","tel"],
      ["Alamat","textarea"],
      ["Kelurahan","text"],
      ["Kecamatan","text"],
      ["Suami/Istri","text"],
      ["Anak","text"],
      ["Usia Jenjang","text"],
      ["Pendidikan","text"],
      ["Pekerjaan","text"]
    ]
  },
  {
    id: "taqwim",
    name: "Proyeksi Taqwim",
    desc: "Proyeksi Muhib ke Muayyid dan Muayyid ke Madya",
    fields: [
      ["Arah Proyeksi","select",[
        "Muhib ke Muayyid",
        "Muayyid ke Madya"
      ]],
      ["Nama Lengkap","text"],
      ["Usia Jenjang","text"],
      ["Pembina","text"]
    ]
  },
  {
    id: "muhib",
    name: "Binaan Muhib",
    desc: "Data binaan UPA Muhib",
    fields: [
      ["Murabbi","text"],
      ["Nama","text"],
      ["No. Hp","tel"],
      ["Alamat","textarea"],
      ["Kelurahan","text"],
      ["Kecamatan","text"],
      ["Suami/Istri","text"],
      ["Anak","text"],
      ["Usia Jenjang","text"],
      ["Pendidikan","text"],
      ["Pekerjaan","text"]
    ]
  }
];

let auth, db, userDoc;
let currentUpa = "";
let currentModule = "dashboard";
let editId = null;
let rows = [];

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.remove("hidden");

  setTimeout(() => {
    $("toast").classList.add("hidden");
  }, 3000);
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[char]));
}

function initFirebase() {
  if (
    !window.FIREBASE_CONFIG ||
    window.FIREBASE_CONFIG.apiKey === "ISI_API_KEY"
  ) {
    throw new Error(
      "Konfigurasi Firebase belum diisi. Baca PETUNJUK-INSTALASI.txt."
    );
  }

  if (!firebase.apps.length) {
    firebase.initializeApp(window.FIREBASE_CONFIG);
  }

  auth = firebase.auth();
  db = firebase.firestore();

  auth.onAuthStateChanged(async user => {
    if (!user) {
      $("app").classList.add("hidden");
      $("loginScreen").classList.remove("hidden");
      return;
    }

    try {
      const snap = await db.collection("users")
        .doc(user.uid)
        .get();

      if (!snap.exists) {
        throw new Error(
          "Profil pengguna belum dibuat oleh Admin Pusat."
        );
      }

      userDoc = snap.data();

      if (!userDoc.active) {
        throw new Error("Akun belum diaktifkan.");
      }

      $("loginScreen").classList.add("hidden");
      $("app").classList.remove("hidden");

      $("whoami").textContent =
        (userDoc.name || user.email) +
        " • " +
        (userDoc.role === "pusat"
          ? "Admin Pusat"
          : userDoc.upaName || userDoc.upaId);

      setupUpa();
      await showModule("dashboard");

    } catch (error) {
      console.error(error);
      $("loginError").textContent = error.message;
      await auth.signOut();
    }
  });
}

function setupUpa() {
  const select = $("upaSelect");
  select.innerHTML = "";

  if (userDoc.role === "pusat") {
    (userDoc.upas || []).forEach(upa => {
      select.add(new Option(upa.name, upa.id));
    });

    select.disabled = false;
    currentUpa = select.value;

    select.onchange = () => {
      currentUpa = select.value;
      showModule(currentModule);
    };

  } else {
    currentUpa = userDoc.upaId;

    select.add(
      new Option(userDoc.upaName || currentUpa, currentUpa)
    );

    select.disabled = true;
  }

  buildNav();
}

function buildNav() {
  $("nav").innerHTML = "";

  const items = [
    {id:"dashboard",name:"Dashboard",icon:"⌂"},
    ...modules.map((module,index) => ({
      id:module.id,
      name:module.name,
      icon:["▤","👥","＋","▦","♙","⇄","♧"][index]
    }))
  ];

  items.forEach(item => {
    const button = document.createElement("button");

    button.className =
      currentModule === item.id ? "active" : "";

    button.innerHTML =
      `<span class="nav-icon">${item.icon}</span>` +
      `<span class="nav-label">${esc(item.name)}</span>`;

    button.onclick = () => showModule(item.id);

    $("nav").append(button);
  });
}

async function getRows(module) {
  if (module.type === "single") {
    const doc = await db.collection("upas")
      .doc(currentUpa)
      .collection("profile")
      .doc("utama")
      .get();

    return doc.exists
      ? [{id:"utama", ...doc.data()}]
      : [];
  }

  const snapshot = await db.collection("upas")
    .doc(currentUpa)
    .collection(module.id)
    .orderBy("createdAt","desc")
    .get();

  return snapshot.docs.map(doc => ({
    id:doc.id,
    ...doc.data()
  }));
}

async function showModule(id) {
  currentModule = id;
  buildNav();

  const module = modules.find(item => item.id === id);

  $("content").innerHTML = "";

  $("excelBtn").style.display =
    id === "dashboard" ? "none" : "";

  $("pdfBtn").style.display =
    id === "dashboard" ? "none" : "";

  if (id === "dashboard") {
    $("pageTitle").textContent = "Dashboard";

    const upaName = userDoc.role === "pusat"
      ? ((userDoc.upas || []).find(
          item => item.id === currentUpa
        ) || {}).name
      : (userDoc.upaName || currentUpa);

    $("pageDesc").textContent =
      "Ringkasan data " + (upaName || currentUpa);

    const counts = [];

    for (const item of modules) {
      const data = await getRows(item);

      counts.push({
        name:item.name,
        count:item.id === "profile"
          ? (data.length ? 1 : 0)
          : data.length
      });
    }

    $("content").innerHTML =
      '<div class="stats">' +
      counts.map(item =>
        `<div class="stat">
          <span>${esc(item.name)}</span>
          <strong>${item.count}</strong>
        </div>`
      ).join("") +
      '</div>' +
      '<div class="panel">' +
      '<h3>Selamat datang</h3>' +
      '<p>Gunakan menu untuk mengisi dan memperbarui data. ' +
      'Perubahan tersimpan langsung ke database online.</p>' +
      `<span class="badge">UPA: ${esc(currentUpa)}</span>` +
      '</div>';

    return;
  }

  $("pageTitle").textContent = module.name;
  $("pageDesc").textContent = module.desc;

  rows = await getRows(module);

  const addLabel = module.type === "single"
    ? (rows.length ? "Edit Profil" : "Isi Profil")
    : "Tambah Data";

  const toolbar =
    `<div class="toolbar">
      <input id="search" placeholder="Cari data...">
      <button id="addBtn" class="primary">${addLabel}</button>
    </div>`;

  const fields = module.fields.map(field => field[0]);

  let table =
    '<div class="table-wrap"><table><thead><tr>' +
    fields.map(field => `<th>${esc(field)}</th>`).join("") +
    (module.type === "single" ? "" : "<th>Aksi</th>") +
    "</tr></thead><tbody>";

  if (!rows.length) {
    table +=
      `<tr><td class="empty" colspan="${fields.length + 1}">
        Belum ada data. Tekan "${addLabel}" untuk mulai mengisi.
      </td></tr>`;

  } else {
    rows.forEach(row => {
      table +=
        "<tr>" +
        fields.map(field =>
          `<td>${esc(row[field])}</td>`
        ).join("") +
        (module.type === "single" ? "" :
          `<td>
            <button class="rowbtn light"
              data-edit="${esc(row.id)}">Edit</button>
            <button class="rowbtn light"
              data-del="${esc(row.id)}">Hapus</button>
          </td>`) +
        "</tr>";
    });
  }

  table += "</tbody></table></div>";

  $("content").innerHTML = toolbar + table;

  $("addBtn").onclick = () =>
    openForm(
      module,
      module.type === "single" ? rows[0] : null
    );

  $("content").querySelectorAll("[data-edit]")
    .forEach(button => {
      button.onclick = () => {
        openForm(
          module,
          rows.find(row => row.id === button.dataset.edit)
        );
      };
    });

  $("content").querySelectorAll("[data-del]")
    .forEach(button => {
      button.onclick = () =>
        deleteRow(module, button.dataset.del);
    });

  $("search").oninput = event => {
    const query = event.target.value.toLowerCase();

    $("content").querySelectorAll("tbody tr")
      .forEach(tr => {
        tr.style.display =
          tr.textContent.toLowerCase().includes(query)
            ? ""
            : "none";
      });
  };
}

function openForm(module, row) {
  editId = row?.id || null;

  $("modalTitle").textContent =
    row ? "Ubah " + module.name : "Tambah " + module.name;

  let html = "";

  for (const field of module.fields) {
    const label = field[0];
    const type = field[1];
    const value = row?.[label] ?? "";

    let input;

    if (type === "textarea") {
      input =
        `<textarea name="${esc(label)}">${esc(value)}</textarea>`;

    } else if (type === "select") {
      input =
        `<select name="${esc(label)}">` +
        field[2].map(option =>
          `<option value="${esc(option)}"
            ${option === value ? "selected" : ""}>
            ${esc(option)}
          </option>`
        ).join("") +
        "</select>";

    } else {
      input =
        `<input name="${esc(label)}"
          type="${type}"
          value="${esc(value)}">`;
    }

    html +=
      `<div class="field">
        <label>${esc(label)}</label>
        ${input}
      </div>`;
  }

  $("formFields").innerHTML = html;
  $("modal").classList.remove("hidden");

  $("dataForm").onsubmit = async event => {
    event.preventDefault();

    const data = {};

    new FormData(event.target).forEach((value,key) => {
      data[key] = value;
    });

    try {
      const ref = db.collection("upas")
        .doc(currentUpa)
        .collection(module.id);

      const timestamp =
        firebase.firestore.FieldValue.serverTimestamp();

      if (module.type === "single") {

        await ref.doc("utama").set(
          {
            ...data,
            updatedAt:timestamp
          },
          {merge:true}
        );

      } else if (editId) {

        // PERBAIKAN:
        // Gunakan set() dengan merge:true, bukan update().
        // Ini mencegah tanda "/" pada nama field dibaca
        // sebagai pemisah jalur oleh Firestore.

        await ref.doc(editId).set(
          {
            ...data,
            updatedAt:timestamp
          },
          {merge:true}
        );

      } else {

        await ref.add({
          ...data,
          createdAt:timestamp
        });

      }

      $("modal").classList.add("hidden");

      toast("Data berhasil disimpan");

      await showModule(module.id);

    } catch (error) {
      console.error(error);
      toast("Gagal menyimpan: " + error.message);
    }
  };
}

async function deleteRow(module,id) {
  if (!confirm("Hapus data ini?")) return;

  try {
    await db.collection("upas")
      .doc(currentUpa)
      .collection(module.id)
      .doc(id)
      .delete();

    toast("Data dihapus");

    await showModule(module.id);

  } catch (error) {
    toast("Gagal menghapus: " + error.message);
  }
}

function exportRows(kind) {
  const module = modules.find(
    item => item.id === currentModule
  );

  if (!module) return;

  if (!rows.length) {
    toast("Belum ada data untuk diekspor");
    return;
  }

  const name =
    (userDoc.upaName || currentUpa) +
    " - " + module.name;

  if (kind === "xlsx") {
    const data = rows.map(row =>
      Object.fromEntries(
        module.fields.map(field => [
          field[0],
          row[field[0]] || ""
        ])
      )
    );

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      module.name.slice(0,31)
    );

    XLSX.writeFile(workbook, name + ".xlsx");

  } else {
    const {jsPDF} = window.jspdf;

    const doc = new jsPDF({
      orientation:"landscape"
    });

    doc.setFontSize(14);
    doc.text(name,14,15);

    doc.autoTable({
      startY:22,
      head:[module.fields.map(field => field[0])],
      body:rows.map(row =>
        module.fields.map(field => row[field[0]] || "")
      ),
      styles:{
        fontSize:7,
        cellPadding:2
      },
      headStyles:{
        fillColor:[22,101,52]
      }
    });

    doc.save(name + ".pdf");
  }
}

$("loginBtn").onclick = async () => {
  try {
    await auth.signInWithEmailAndPassword(
      $("email").value.trim(),
      $("password").value
    );

  } catch (error) {
    $("loginError").textContent =
      "Login gagal: " + error.message;
  }
};

$("logoutBtn").onclick = () => auth.signOut();

$("excelBtn").onclick = () => exportRows("xlsx");

$("pdfBtn").onclick = () => exportRows("pdf");

$("closeModal").onclick = $("cancelBtn").onclick = () => {
  $("modal").classList.add("hidden");
};

try {
  initFirebase();
} catch (error) {
  $("loginError").textContent = error.message;
}
