// Lista de palabras comunes en español (sin tildes ni ñ para que sean fáciles de teclear).
const RAW = `
abeja abrazo aceite agua aguila ala alba alegre almendra alto amigo ancla anillo arbol arena
arroz asado atlas avion azul bahia balcon banco barco barro bosque brisa broma bruja buho
caballo cabra cacao cafe caja calle calma cama camino campo canal cancion canela carta casa
castillo cebolla cena cereza cielo cine circo ciudad clave cobre cocina cohete collar color
cometa conejo copa coral corona cuerda cueva dado delfin desierto diente disco domingo dragon
ducha duna eco eje elefante espejo estrella faro fiesta flecha flor foca fresa fruta fuego
fuente galaxia gallo ganso gato gigante globo gota grano grillo guitarra hada hielo hierba
hoja hongo horno hueso huevo humo imán isla jabon jardin jirafa joya juego jungla lago
lampara lapiz largo laurel leche leon libro lima limon lince lirio llave lluvia lobo luna
madera maiz mango manzana mapa mar marea martes mesa miel mono montana mora mundo museo
musica naranja nave niebla nido nieve noche norte nube nuez oasis ocaso oceano oliva onda
oro oso otono oveja palma paloma pan papel parque pato pera perla piano piedra pino pirata
planeta playa pluma polvo puente puerta pulpo queso radio rana rayo reloj rio robot roca
rosa rubi sal salsa selva semilla sol sombra sopa tambor taza tejado tierra tigre tomate
torre tren trigo trueno tulipan uva vaca valle vela verano viento violin volcan zafiro zorro
`

export const WORDS = Array.from(new Set(RAW.trim().split(/\s+/).map((w) => w.normalize('NFD').replace(/[̀-ͯ]/g, ''))))
