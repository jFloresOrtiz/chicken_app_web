const video = document.getElementById("video");
const canvasElement = document.getElementById("canvas");
const canvas = canvasElement.getContext("2d");
const agregarBtn = document.getElementById("agregar-btn");
const listaTablaBody = document.querySelector("#lista-tabla tbody");
const output = document.getElementById("output");
const startButton = document.getElementById("start");
const toggleButton = document.getElementById("toggle-camera");
const stopButton = document.getElementById("stop-camera");

let videoInputDevices = [];
let selectedDeviceId = null;
let usingFrontCamera = false;
let scanning = false;

// Instancia del lector ZXing
const codeReader = new ZXing.BrowserMultiFormatReader();

// Inicializar cámaras
async function initCameras() {
    videoInputDevices = await codeReader.listVideoInputDevices();
    if (videoInputDevices.length === 0) {
        output.textContent = "❌ No se encontró ninguna cámara";
        return;
    }
    selectedDeviceId = videoInputDevices[0].deviceId; // trasera por defecto
}

// Función para iniciar cámara
async function startCamera() {
    if (!selectedDeviceId) return;

    // Detener cámara anterior si existe
    codeReader.reset();

    codeReader.decodeFromVideoDevice(selectedDeviceId, "video", (result, err) => {
        if (result) {
            output.textContent = "✅ Código detectado: " + result.text;
            codeReader.reset();
            consultarInventario2(result.text);
        }
        if (err && !(err instanceof ZXing.NotFoundException)) {
            console.error(err);
        }
    });
}

// Función para apagar cámara
function stopCamera() {
    codeReader.reset(); // Detiene el stream de ZXing
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
        video.srcObject = null;
    }
    output.textContent = "🛑 Cámara apagada";
}

// Botón iniciar cámara
startButton.addEventListener("click", async () => {
    await initCameras();
    startCamera();
});

// Botón cambiar cámara
toggleButton.addEventListener("click", async () => {
    if (videoInputDevices.length < 2) {
        alert("No hay otra cámara disponible");
        return;
    }
    usingFrontCamera = !usingFrontCamera;
    selectedDeviceId = usingFrontCamera ? videoInputDevices[1].deviceId : videoInputDevices[0].deviceId;
    startCamera();
});

// Botón apagar cámara
stopButton.addEventListener("click", () => {
    stopCamera();
});

// Función consultar inventario
async function consultarInventario2(codigo) {
    output.textContent = "⏳ Consultando producto...";
    try {
        const response = await fetch(`https://chicken-app-wxx3.onrender.com/api/inventario?codigo=${codigo}`);
        if (!response.ok) throw new Error("Producto no encontrado");

        const producto = await response.json();

        document.getElementById("prod-codigo").textContent = producto.data.codigo;
        document.getElementById("prod-descripcion").textContent = producto.data.descripcion;
        document.getElementById("prod-unidad").textContent = producto.data.unidad;

        output.textContent = "✅ Producto cargado: " + producto.data.descripcion;
    } catch (err) {
        output.textContent = "❌ Error al consultar el producto: " + err.message;
        console.error(err);
    }
}

// Botón agregar a lista
agregarBtn.addEventListener("click", () => {
    const codigo = document.getElementById("prod-codigo").textContent;
  const descripcion = document.getElementById("prod-descripcion").textContent;
  const unidad = document.getElementById("prod-unidad").textContent;

  if (!codigo) {
    alert("Primero seleccione un producto");
    return;
  }

  const producto = { codigo, descripcion, unidad };
  agregarProducto(producto);
});

// Función para agregar producto a la lista
function agregarProducto(p) {
  const cantidad = document.getElementById("prod-cantidad").value || 1;
  const tabla = document.querySelector("#lista-tabla tbody");

  const fila = document.createElement("tr");
  fila.innerHTML = `
    <td>${p.codigo}</td>
    <td>${p.descripcion.trim()}</td>
    <td>${p.unidad.trim()}</td>
    <td>${cantidad}</td>
    <td>
      <button class="btn btn-danger btn-sm eliminar-btn">🗑 Eliminar</button>
    </td>
  `;

  tabla.appendChild(fila);

  // Evento para eliminar la fila
  fila.querySelector(".eliminar-btn").addEventListener("click", () => {
    fila.remove();
  });
}


document.addEventListener("DOMContentLoaded", () => {
  let productos = [];

  // Cambia esta URL por la de tu API
  const API_URL = "https://chicken-app-wxx3.onrender.com/api/inventario/all";

  // Cargar productos desde la API al iniciar la página
  fetch(API_URL)
    .then(res => res.json())
    .then(data => {
      productos = data.data || [];
      console.log("Productos cargados:", productos.length);
    })
    .catch(err => console.error("Error al cargar productos:", err));

  // Elementos del DOM
  const inputBuscar = document.getElementById("buscar-producto");
  const listaSugerencias = document.getElementById("sugerencias");
  const botonLimpiar = document.getElementById("limpiar-btn");

  // Buscar mientras escribe
  inputBuscar.addEventListener("input", function() {
    const valor = this.value.toLowerCase().trim();
    listaSugerencias.innerHTML = "";

    if (valor.length === 0) return;

    const filtrados = productos.filter(p =>
      p.codigo.toLowerCase().includes(valor) ||
      p.descripcion.toLowerCase().includes(valor)
    );

    filtrados.slice(0, 5).forEach(p => {
      const li = document.createElement("li");
      li.classList.add("list-group-item", "list-group-item-action");
      li.textContent = `${p.codigo} - ${p.descripcion.trim()}`;
      li.onclick = () => {
        inputBuscar.value = p.descripcion.trim();
        listaSugerencias.innerHTML = "";
        mostrarProducto(p);
      };
      listaSugerencias.appendChild(li);
    });
  });

  // Evento del botón Buscar
botonLimpiar.addEventListener("click", () => {
  inputBuscar.value = "";        // Limpia el campo de texto
  listaSugerencias.innerHTML = ""; // Limpia la lista de sugerencias (opcional)
  inputBuscar.focus();           // Devuelve el foco al textbox

      document.getElementById("prod-codigo").textContent = "";
    document.getElementById("prod-descripcion").textContent = "";
    document.getElementById("prod-unidad").textContent = "";
    document.getElementById("prod-cantidad").value = 1;
});


  // Función para mostrar detalles del producto
  function mostrarProducto(p) {
    document.getElementById("prod-codigo").textContent = p.codigo;
    document.getElementById("prod-descripcion").textContent = p.descripcion.trim();
    document.getElementById("prod-unidad").textContent = p.unidad.trim();
  }
});
