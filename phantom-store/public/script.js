window.onload = () => {
  const loader = document.getElementById("loader");
  if (loader) loader.style.display = "none";
};

async function redeem() {
  const code = document.getElementById("key").value;

  const res = await fetch("/redeem", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ code })
  });

  alert(await res.text());
}

function logout() {
  fetch("/logout", { method: "POST" })
    .then(() => window.location = "index.html");
}

async function addKey() {
  const code = document.getElementById("code").value;
  const duration = document.getElementById("days").value;

  const res = await fetch("/admin/add-key", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ code, duration })
  });

  alert(await res.text());
}