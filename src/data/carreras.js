// Para agregar una carrera: id, nombre, colores, texto, url y su logo en public/img/logo-<id>.webp. Sin url, la tarjeta muestra «Pronto».
export const completo = (c) => c.nombre;

// El orden de esta lista es el orden en que salen en la web
export const CARRERAS = [
  { id: 'computacion', nombre: 'Ciencias de la Computación', fondo: '#0B2738', acento: '#38BDF8', url: '', texto: 'Algoritmos, teoría de la computación, inteligencia artificial y desarrollo científico.' },
  { id: 'estadistica', nombre: 'Estadística', fondo: '#231942', acento: '#A78BFA', url: '', texto: 'Modela datos, probabilidad e inferencia para tomar decisiones con rigor.' },
  { id: 'biologica', nombre: 'Ingeniería Biológica', fondo: '#0D3B2E', acento: '#34D399', url: '', texto: 'Une biología, biotecnología y procesos de ingeniería para crear soluciones vivas.' },
  { id: 'fisica', nombre: 'Ingeniería Física', fondo: '#0F294A', acento: '#60A5FA', url: '', texto: 'Lleva la física moderna, la óptica, los materiales y la instrumentación a la tecnología.' },
  { id: 'matematicas', nombre: 'Matemáticas', fondo: '#3B1224', acento: '#F472B6', url: '', texto: 'Estructuras, análisis y modelación matemática en el corazón de toda ciencia.' },
  { id: 'quimica', nombre: 'Química', fondo: '#1E3524', acento: '#A3E635', url: '', texto: 'Estudia la materia, sus transformaciones y el análisis molecular sostenible.' },
];