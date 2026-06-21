const ESTADOS_VALIDOS = [
    "Pendiente",
    "En progreso",
    "Completada"
];


const usuarioActual =
JSON.parse(localStorage.getItem("usuarioActual"));

if (!usuarioActual || !usuarioActual.id) {
  alert("Sesión inválida");
  location.href = "../index.html";
}


console.log("USUARIO ACTUAL:", usuarioActual);
console.log("ID DOCENTE:", usuarioActual.id);


let materiasDocente = [];


// =========================
// CARGA INICIAL
// =========================

document.addEventListener("DOMContentLoaded",()=>{

    cargarDocente();

});


async function cargarDocente(){


    materiasDocente =
    await obtenerMateriasDocente();


    cargarSelectorMaterias();


    document.getElementById("bienvenida")
    .innerText =
    "Bienvenido, " + usuarioActual.nombre;


    mostrarTareas();

    mostrarEstadisticas();


    cambiarSeccion("inicio");
    cargarActividadDocente();

}



// =========================
// ACTIVIDAD DOCENTE / ESTUDIANTES
// =========================

async function cargarActividadDocente(){

  const { data: tareas } = await supabaseClient
    .from("tareas")
    .select("*");

  const { data: evidencias } = await supabaseClient
    .from("evidencias")
    .select("*");

  const actividad = document.getElementById("actividadReciente");
  const resumen = document.getElementById("resumenCurso");

const ultimasEvidencias = evidencias
  .sort((a,b)=> new Date(b.fecha_subida) - new Date(a.fecha_subida))
  .slice(0,5);

actividad.innerHTML = ultimasEvidencias.length
  ? ultimasEvidencias.map(e => `
      <div class="usuario">
        📎 <strong>${e.estudiante?.nombre || "Alumno"}</strong>
        envió evidencia en:
        <strong>${e.tarea?.titulo || "Tarea eliminada"}</strong>
      </div>
    `).join("")
  : "<p>No hay actividad reciente</p>";

  resumen.innerHTML = `
    <div class="estadisticas">

      <div class="tarjeta-mini">
        <strong>${tareas.length}</strong>
        <p>Tareas</p>
      </div>

      <div class="tarjeta-mini">
        <strong>${evidencias.length}</strong>
        <p>Entregas</p>
      </div>

    </div>
  `;
}


async function verEvidencias(tareaId){

  console.log("Buscando evidencia tarea:", tareaId);


  const contenedor =
  document.getElementById("panelEvidencias");


  contenedor.innerHTML =
  "<h3>📎 Cargando evidencias...</h3>";


  const { data, error } =
  await supabaseClient
  .from("evidencias")
  .select(`
    *,
    estudiante:estudiante_id(nombre)
  `)
  .eq(
    "tarea_id",
    tareaId
  );


  if(error){

    console.log("ERROR EVIDENCIAS:",error);

    contenedor.innerHTML =
    "<p>Error cargando evidencias</p>";

    return;
  }



  if(data.length===0){

    contenedor.innerHTML =
    `
    <div class="tarjeta">
    <h3>📎 Evidencias</h3>

    <p>
    Este estudiante todavía no ha enviado evidencia.
    </p>

    </div>
    `;

    return;
  }




  let html =
  `
  <div class="tarjeta">

  <h3>📎 Evidencias</h3>
  `;



  data.forEach(e=>{


  html +=
  `

  <div class="usuario">

  👨‍🎓
  <strong>
  ${e.estudiante?.nombre}
  </strong>


  <br><br>


  📄
  <a href="${e.archivo_url}" target="_blank">
  Ver archivo
  </a>


  <br><br>


  Nota:

  <input 
  type="number"
  id="nota-${e.id}"
  value="${e.calificacion || ""}"
  >


  <br><br>


  Comentario:

  <input
  type="text"
  id="comentario-${e.id}"
  value="${e.comentario || ""}"
  >


  <br><br>


  <button onclick="calificarEvidencia(${e.id})">

  Guardar calificación

  </button>


  </div>

  <hr>


  `;


  });



  html += "</div>";


  contenedor.innerHTML = html;


}

async function calificarEvidencia(id){

  const nota = document.getElementById(`nota-${id}`).value;
  const comentario = document.getElementById(`comentario-${id}`).value;

  const { error } = await supabaseClient
    .from("evidencias")
    .update({
      calificacion: nota,
      comentario: comentario,
      revisado: true
    })
    .eq("id", id);

  if(error){
    console.log(error);
    alert("Error al guardar calificación");
    return;
  }

  alert("Calificación guardada");
}



async function obtenerEstudiantes(){


const {data,error} =
await supabaseClient
.from("usuario")
.select("*")
.eq("rol","estudiante");


if(error){
console.log(error);
return [];
}


return data;


}




// =========================
// MATERIAS DOCENTE
// =========================

async function obtenerMateriasDocente(){

  const { data, error } = await supabaseClient
    .from("docente_materias")
    .select(`
      materia_id,
      materia:materia_id(nombre)
    `)
    .eq("docente_id", usuarioActual.id);

  console.log("MATERIAS DOCENTE:", data, error);

  if(error){
    return [];
  }

  return data || [];
}



// =========================
// SELECTOR DE MATERIAS
// =========================
function cargarSelectorMaterias() {
  const contenedor = document.getElementById("materiaDocente");

  if (!contenedor) {
    console.log("No existe #materiaDocente");
    return;
  }

  contenedor.innerHTML = "";

  const label = document.createElement("p");
  label.innerText = "📚 Seleccione materia";
  contenedor.appendChild(label);

  if (!materiasDocente || materiasDocente.length === 0) {
    contenedor.innerHTML += "<p>No tienes materias asignadas</p>";
    return;
  }

  materiasDocente.forEach(m => {
    const nombre = m.materia?.nombre;

    if (!nombre) return;

    const chip = document.createElement("div");
    chip.className = "materia-chip";

    chip.innerText = nombre;
    chip.dataset.id = m.materia_id;

    chip.onclick = () => {
      chip.classList.toggle("activa");

      console.log(
        "Seleccionadas:",
        document.querySelectorAll(".materia-chip.activa").length
      );
    };

    contenedor.appendChild(chip);
  });

  console.log("Materias renderizadas:", materiasDocente.length);
}




// =========================
// ESTADISTICAS
// =========================


async function mostrarEstadisticas(){


const {data:tareas,error}=
await supabaseClient
.from("tareas")
.select(`
*,
usuario:estudiante_id(
nombre
),
materia:materia_id(
nombre
)
`)
.eq(
"docente_id",
usuarioActual.id
);



if(error){

console.log(error);
return;

}





const {data:usuarios}=
await supabaseClient
.from("usuario")
.select("*")
.eq(
"rol",
"estudiante"
);





const estudiantes = usuarios?.length || 0;




const pendientes =
tareas.filter(
t=>t.estado==="Pendiente"
).length;





const progreso =
tareas.filter(
t=>t.estado==="En progreso"
).length;





const completadas =
tareas.filter(
t => (t.estado || "").trim().toLowerCase() === "completada"
).length;




const tareasUnicas =
[
...new Set(
tareas.map(
t=>t.titulo
)
)
];


const totalTareas =
tareasUnicas.length;





let porcentaje = 0;


if(totalTareas > 0){

porcentaje =
Math.round(
(completadas / totalTareas) * 100
);

}







const materias =
[...new Set(
tareas.map(t=>t.materia_id)
)]
.length;









document.getElementById(
"estadisticas"
)
.innerHTML = `



<div class="estadisticas">





<div class="tarjeta-mini">

<h2>👨‍🎓</h2>

<strong>
${estudiantes}
</strong>

<p>
Estudiantes
</p>

</div>






<div class="tarjeta-mini">

<h2>📚</h2>

<strong>
${materias}
</strong>

<p>
Materias
</p>

</div>







<div class="tarjeta-mini">

<h2>📝</h2>

<strong>
${totalTareas}
</strong>

<p>
Tareas creadas
</p>

</div>







<div class="tarjeta-mini">

<h2>✅</h2>

<strong>
${porcentaje}%
</strong>

<p>
Completadas
</p>

</div>





</div>



`;











mostrarActividadReciente(tareas);

mostrarEstadoClases(tareas);



}


async function mostrarActividadReciente(tareas){


const contenedor =
document.getElementById(
"actividadReciente"
);


if(!contenedor){
return;
}



if(!tareas || tareas.length===0){


contenedor.innerHTML =
`
<p>
No hay actividad reciente.
</p>
`;

return;

}




// agrupar tareas por título

let agrupadas = {};



tareas.forEach(t=>{


if(!agrupadas[t.titulo]){


agrupadas[t.titulo]=[];

}


agrupadas[t.titulo].push(t);


});





let html="";



Object.keys(agrupadas)
.slice(0,5)
.forEach((titulo,index)=>{



let grupo =
agrupadas[titulo];



let estudiantes="";



grupo.forEach(t=>{


estudiantes +=
`

<div class="detalle-estudiante">


👨‍🎓
${t.usuario?.nombre || "Sin nombre"}



<br>


Estado:
<strong>
${t.estado}
</strong>


</div>


`;



});





html +=
`

<div class="actividad-item">



<strong>
📝 ${titulo}
</strong>

<br>

📚 ${grupo[0].materia?.nombre || "Sin materia"}


<br>


👥 Estudiantes:
${grupo.length}



<br><br>



<button onclick="toggleActividad(${index})">


Ver estudiantes ▼


</button>



<div
id="actividad-${index}"
style="display:none;">


<br>

${estudiantes}


</div>



</div>



<br>


`;



});



contenedor.innerHTML=html;



}

async function mostrarEstadoClases(tareas){


const contenedor =
document.getElementById(
"estadoClases"
);


if(!contenedor){
    return;
}



if(!tareas || tareas.length===0){

contenedor.innerHTML =
`
<p>
No hay tareas asignadas todavía.
</p>
`;

return;

}




let agrupadas = {};



tareas.forEach(t=>{


if(!agrupadas[t.titulo]){

agrupadas[t.titulo] = [];

}


agrupadas[t.titulo].push(t);



});




let html = "";



Object.keys(agrupadas)
.forEach(titulo=>{



let grupo =
agrupadas[titulo];



let total =
grupo.length;



let completadas =
grupo.filter(
t => (t.estado || "").trim().toLowerCase() === "completada"
).length;

let porcentaje =
total > 0
  ? Math.round((completadas / total) * 100)
  : 0;



html +=
`

<div class="actividad-item">


<strong>
📝 ${titulo}
</strong>


<br>


📚 Materia:
${grupo[0].materia?.nombre || "Sin materia"}



<br><br>



👨‍🎓 Cumplieron:

<strong>
${completadas} de ${total}
</strong>



<br>



<div class="barra">

<div 
class="progreso"
style="
width:${porcentaje}%
">
</div>

</div>



<small>
${porcentaje}% completado
</small>



</div>


<br>


`;




});



contenedor.innerHTML = html;


}


function toggleTareas(id){

  const secciones = [
    "tareasPendientes",
    "tareasProgreso",
    "tareasRevision",
    "tareasRevisadas"
  ];

  secciones.forEach(s => {
    const div = document.getElementById(s);
    if(div) div.style.display = "none";
  });

  const activa = document.getElementById(id);

  if(activa){
    const visible = getComputedStyle(activa).display !== "none";
    activa.style.display = visible ? "none" : "block";
  }
}

// =========================
// ESTUDIANTES DOCENTE
// =========================


async function mostrarEstudiantes(){


const contenedor =
document.getElementById(
"listaEstudiantes"
);



if(!contenedor){
    return;
}



const {data: estudiantes, error} =
await supabaseClient
.from("usuario")
.select("*")
.eq(
"rol",
"estudiante"
);



if(error){

console.log(error);
return;

}



const {data:tareas} =
await supabaseClient
.from("tareas")
.select("*")
.eq(
"docente_id",
usuarioActual.id
);



let html = "";



estudiantes.forEach(estudiante=>{


const tareasEstudiante =
tareas.filter(
t =>
t.estudiante_id === estudiante.id
);



const completadas =
tareasEstudiante.filter(
t =>
t.estado==="Completada"
)
.length;



const pendientes =
tareasEstudiante.filter(
t =>
t.estado==="Pendiente"
)
.length;



let porcentaje = 0;



if(tareasEstudiante.length>0){

porcentaje =
Math.round(
(completadas / tareasEstudiante.length)
*100
);

}



html +=
`

<div class="usuario">


<h3>
👨‍🎓 ${estudiante.nombre}
</h3>


📚 Tareas asignadas:
<strong>
${tareasEstudiante.length}
</strong>


<br>


✅ Completadas:
<strong>
${completadas}
</strong>


<br>


🕒 Pendientes:
<strong>
${pendientes}
</strong>


<br><br>


Progreso:

<div class="barra-contenedor">

<div 
class="barra-progreso"
style="width:${porcentaje}%">

</div>

</div>


<p>
${porcentaje}% completado
</p>


</div>


`;



});



if(html===""){

html =
"<p>No hay estudiantes registrados</p>";

}



contenedor.innerHTML = html;



}

// =========================
// REPORTES
// =========================


async function mostrarReportes(){


const contenedor =
document.getElementById(
"reporteGeneral"
);



if(!contenedor){
return;
}




const {data:tareas,error}=
await supabaseClient
.from("tareas")
.select(`
*,
materia:materia_id(
nombre
),
usuario:estudiante_id(
nombre
)
`)
.eq(
"docente_id",
usuarioActual.id
);



if(error){

console.log(error);
return;

}




if(tareas.length===0){

contenedor.innerHTML =
`
<p>
No existen tareas para generar reportes.
</p>
`;

return;

}





let materias = {};




tareas.forEach(t=>{


let nombreMateria =
t.materia?.nombre ||
"Sin materia";



if(!materias[nombreMateria]){

materias[nombreMateria]=[];

}



materias[nombreMateria].push(t);



});





let html="";




Object.keys(materias)
.forEach(materia=>{


let lista =
materias[materia];



// tareas únicas por título

let tareasUnicas =
[
...new Set(
lista.map(
t=>t.titulo
)
)
];



let total =
tareasUnicas.length;



let completadas =
[
...new Set(
lista
.filter(
t=>t.estado==="Completada"
)
.map(
t=>t.titulo
)
)
].length;



let porcentaje =
Math.round(
(completadas/total)*100
);



html +=
`

<div class="usuario">


<h3>
📚 ${materia}
</h3>



<p>

Tareas:
<strong>
${total}
</strong>

</p>



<div class="barra-contenedor">


<div 
class="barra-progreso"
style="width:${porcentaje}%">

</div>


</div>



<p>
Rendimiento:
<strong>
${porcentaje}%
</strong>
</p>




<button onclick="toggleReporte('${materia}')">

Ver detalle ▼

</button>



<div 
id="reporte-${materia}"
style="display:none;">



`;



lista.forEach(t=>{


html +=
`

<p>

👨‍🎓
${t.usuario?.nombre || "Sin estudiante"}

<br>

📝
${t.titulo}

<br>

Estado:
<strong>
${t.estado}
</strong>

</p>

<hr>


`;


});



html +=
`

</div>


</div>

<br>


`;



});




contenedor.innerHTML = html;



}



function toggleReporte(materia){


const div =
document.getElementById(
"reporte-"+materia
);



if(!div)return;



if(div.style.display==="none"){

div.style.display="block";

}else{

div.style.display="none";

}


}


// =========================
// CREAR TAREA
// =========================


async function asignarATodos(){

  let titulo = document.getElementById("tituloGlobal").value.trim();
  let fecha = document.getElementById("fechaGlobal").value;

  const materiasSeleccionadas = document.querySelectorAll(".materia-chip.activa");

  if(!titulo || !fecha || materiasSeleccionadas.length === 0){
    alert("Complete todos los campos");
    return;
  }

  let estudiantes = await obtenerEstudiantes();

  let tareas = [];

  materiasSeleccionadas.forEach(m => {

    estudiantes.forEach(e => {

      tareas.push({
        titulo,
        descripcion: "",
        materia_id: m.dataset.id,
        docente_id: usuarioActual.id,
        estudiante_id: e.id,
        fecha_limite: fecha,
        estado: "Pendiente",
        observacion: ""
      });

    });

  });

  const { error } = await supabaseClient
    .from("tareas")
    .insert(tareas);

  if(error){
    console.log(error);
    alert("Error guardando tarea");
    return;
  }

  alert("Tarea asignada correctamente");

  mostrarTareas();
}





// =========================
// MOSTRAR TAREAS
// =========================


async function mostrarTareas(){

  const contenedor = document.getElementById("listaTareas");
  if(!contenedor) return;


  const {data,error}= await supabaseClient
    .from("tareas")
    .select(`
      *,
      usuario:estudiante_id(nombre),
      materia:materia_id(nombre)
    `)
    .eq("docente_id", usuarioActual.id)
    .order("id",{ascending:false});


  if(error){
    console.log(error);
    return;
  }



  const {data:evidencias}= await supabaseClient
  .from("evidencias")
  .select("*");



  let pendientes="";
  let progreso="";
  let revision="";
  let revisadas="";

  document.getElementById("tareasPendientes").style.display="none";
document.getElementById("tareasProgreso").style.display="none";
document.getElementById("tareasRevision").style.display="none";
document.getElementById("tareasRevisadas").style.display="none";



  data.forEach(t=>{


    let ev = evidencias.find(
      e=>e.tarea_id===t.id
    );



    let tarjeta = `

    <div class="usuario">

      <strong>
      👨‍🎓 ${t.usuario?.nombre || ""}
      </strong>

      <br><br>

      📝 ${t.titulo}

      <br>

      📚 ${t.materia?.nombre || ""}

      <br>

      Estado:
      <strong>
      ${t.estado}
      </strong>


      <br><br>


      <button onclick="verEvidencias(${t.id})">
      📎 Ver evidencia
      </button>


      <br><br>


      ${
      t.estado!=="Completada"
      ?
      `
      <button onclick="editarEstado(${t.id})">
      Cambiar Estado
      </button>
      `
      :
      `
      <p style="color:gray;">
      🔒 Estado bloqueado por evidencia enviada
      </p>
      `
      }


      <button onclick="eliminarTarea(${t.id})">
      Eliminar
      </button>


    </div>

    <br>

    `;



    if(t.estado==="Pendiente"){

      pendientes += tarjeta;

    }



    if(t.estado==="En progreso"){

      progreso += tarjeta;

    }



    if(t.estado==="Completada" && ev){


      if(ev.revisado){

        revisadas += tarjeta;

      }else{

        revision += tarjeta;

      }

    }


  });




  contenedor.innerHTML =
  `
  <h3>📋 Todas las tareas</h3>

  ${data.length===0
  ?
  "<p>No existen tareas</p>"
  :
  "Tareas cargadas correctamente"
  }
  `;



  document.getElementById("tareasPendientes")
  .innerHTML =
  pendientes || "<p>No hay pendientes</p>";



  document.getElementById("tareasProgreso")
  .innerHTML =
  progreso || "<p>No hay tareas en progreso</p>";



  document.getElementById("tareasRevision")
  .innerHTML =
  revision || "<p>No hay evidencias por revisar</p>";



  document.getElementById("tareasRevisadas")
  .innerHTML =
  revisadas || "<p>No hay revisadas</p>";

}





async function editarEstado(id){


let estado =
prompt(
"Pendiente\nEn progreso\nCompletada"
);



if(!ESTADOS_VALIDOS.includes(estado))
return;



await supabaseClient
.from("tareas")
.update({
estado
})
.eq("id",id);



mostrarTareas();

}





async function eliminarTarea(id){


if(!confirm("¿Eliminar tarea?"))
return;



await supabaseClient
.from("tareas")
.delete()
.eq("id",id);



mostrarTareas();

}





// =========================
// NAVEGACION
// =========================


function cambiarSeccion(nombre){


document
.querySelectorAll(".seccion")
.forEach(s=>{

s.style.display="none";

});



let activa =
document.getElementById(nombre);



if(activa){

activa.style.display="block";


}



// cargar reportes solo cuando entra

if(nombre==="reportes"){

mostrarReportes();

}


}





function cerrarSesion(){

localStorage.removeItem("usuarioActual");

location.assign("../index.html");

}

function toggleTareas(id){


const secciones =
[
"tareasPendientes",
"tareasRevision",
"tareasRevisadas"
];


secciones.forEach(s=>{


let div =
document.getElementById(s);


if(div){

div.style.display="none";

}


});



const activa =
document.getElementById(id);



if(activa){

if(activa.style.display==="block"){

activa.style.display="none";

}else{

activa.style.display="block";

}

}


}