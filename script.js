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
    const cantidad = parseFloat(document.getElementById("prod-cantidad").value) || 1;
    const precio = parseFloat(document.getElementById("prod-precio").value) || 0;
    const total = (cantidad * precio).toFixed(2);

    if (!codigo) {
        alert("No hay producto para agregar.");
        return;
    }

    const row = document.createElement("tr");
    row.innerHTML = `
        <td>${codigo}</td>
        <td>${descripcion}</td>
        <td>${unidad}</td>
        <td>${cantidad}</td>
        <td>${precio.toFixed(2)}</td>
        <td>${total}</td>
    `;
    listaTablaBody.appendChild(row);

    // Limpiar campos
    document.getElementById("prod-cantidad").value = 1;
    document.getElementById("prod-precio").value = "0.00";
});
