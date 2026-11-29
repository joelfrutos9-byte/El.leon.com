
import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import Entrenamiento from './Entrenamiento';
import {
  PackagePlus,
  Video,
  Check,
  AlertCircle,
  Dumbbell
} from 'lucide-react';

export default function Admin() {
  const [tabAdmin, setTabAdmin] = useState('post');
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const [postForm, setPostForm] = useState({
    title: '',
    category: 'Vlog / Diario Deportivo',
    video_url: '',
    description: ''
  });

  const [prodForm, setProdForm] = useState({
    name: '',
    tagline: '',
    line: 'LÍNEA ORIGINAL',
    price: '',
    deposit: '',
    image: '',
    badge: 'PREVENTA',
    is_green: false,
    description: '',
    sizes: 'S, M, L, XL, XXL'
  });

  const handleSavePost = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMensaje(null);

    try {
      const { error } = await supabase.from('posts').insert([{
        title: postForm.title,
        category: postForm.category,
        video_url: postForm.video_url,
        description: postForm.description,
        access_type: 'public'
      }]);

      if (error) throw error;

      setMensaje({
        type: 'success',
        text: '¡Publicación subida con éxito!'
      });

      setPostForm({
        title: '',
        category: 'Vlog / Diario Deportivo',
        video_url: '',
        description: ''
      });
    } catch (err) {
      setMensaje({
        type: 'error',
        text: 'Error al publicar: ' + err.message
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMensaje(null);

    const priceNum = parseFloat(prodForm.price) || 0;
    const depositNum =
      parseFloat(prodForm.deposit) || (priceNum / 2);
    const balanceNum = priceNum - depositNum;
    const sizesArray = prodForm.sizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const { error } = await supabase.from('products').insert([{
        name: prodForm.name,
        tagline: prodForm.tagline,
        line: prodForm.line,
        price: priceNum,
        deposit: depositNum,
        balance: balanceNum,
        image: prodForm.image,
        badge: prodForm.badge,
        is_green: prodForm.is_green,
        description: prodForm.description,
        sizes: sizesArray
      }]);

      if (error) throw error;

      setMensaje({
        type: 'success',
        text: '¡Producto publicado con éxito!'
      });

      setProdForm({
        name: '',
        tagline: '',
        line: 'LÍNEA ORIGINAL',
        price: '',
        deposit: '',
        image: '',
        badge: 'PREVENTA',
        is_green: false,
        description: '',
        sizes: 'S, M, L, XL, XXL'
      });
    } catch (err) {
      setMensaje({
        type: 'error',
        text: 'Error al cargar producto: ' + err.message
      });
    } finally {
      setLoading(false);
    }
  };

  const cambiarPestana = (pestana) => {
    setTabAdmin(pestana);
    setMensaje(null);
  };

  const estiloBoton = (pestana) =>
    `flex items-center justify-center gap-2 p-3 rounded-2xl text-[10px] sm:text-xs font-black uppercase transition-all border ${
      tabAdmin === pestana
        ? 'bg-yellow-400 text-black border-yellow-400 shadow-lg shadow-yellow-400/10'
        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
    }`;

  return (
    <div className="max-w-5xl mx-auto bg-zinc-950 border border-zinc-800 p-4 sm:p-8 rounded-3xl space-y-6">

      <div className="text-center space-y-1">
        <span className="text-[10px] font-black tracking-widest text-yellow-400 uppercase bg-yellow-400/10 border border-yellow-500/20 px-3 py-1 rounded-full">
          GESTOR DE MARCA & CONTENIDOS
        </span>

        <h2 className="text-2xl font-black text-white uppercase tracking-tight">
          🥊 PANEL DE CONTROL CREADOR
        </h2>

        <p className="text-xs text-zinc-400">
          Administrá tus publicaciones, productos y entrenamiento.
        </p>
      </div>

      {/* NAVEGACIÓN DEL ADMIN */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2">

        <button
          type="button"
          onClick={() => cambiarPestana('post')}
          className={estiloBoton('post')}
        >
          <Video className="w-4 h-4 shrink-0" />
          <span>Videos</span>
        </button>

        <button
          type="button"
          onClick={() => cambiarPestana('producto')}
          className={estiloBoton('producto')}
        >
          <PackagePlus className="w-4 h-4 shrink-0" />
          <span>Productos</span>
        </button>

        <button
          type="button"
          onClick={() => cambiarPestana('entrenamiento')}
          className={estiloBoton('entrenamiento')}
        >
          <Dumbbell className="w-4 h-4 shrink-0" />
          <span>Entrenamiento</span>
        </button>

      </div>

      {/* MENSAJES */}
      {mensaje && (
        <div className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 ${
          mensaje.type === 'success'
            ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
            : 'bg-red-950 text-red-400 border border-red-500/30'
        }`}>
          {mensaje.type === 'success'
            ? <Check className="w-4 h-4 shrink-0" />
            : <AlertCircle className="w-4 h-4 shrink-0" />
          }
          <span>{mensaje.text}</span>
        </div>
      )}

      {/* PESTAÑA: VIDEOS */}
      {tabAdmin === 'post' && (
        <form
          onSubmit={handleSavePost}
          className="space-y-4 text-xs pt-2"
        >
          <div>
            <label className="block text-zinc-400 font-bold uppercase mb-1">
              Título de la publicación *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Desde Adentro #01"
              value={postForm.title}
              onChange={(e) => setPostForm({
                ...postForm,
                title: e.target.value
              })}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-yellow-400"
            />
          </div>

          <div>
            <label className="block text-zinc-400 font-bold uppercase mb-1">
              Categoría
            </label>
            <select
              value={postForm.category}
              onChange={(e) => setPostForm({
                ...postForm,
                category: e.target.value
              })}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
            >
              <option value="Vlog / Diario Deportivo">
                Vlog / Diario Deportivo
              </option>
              <option value="Detrás de Escena Marca">
                Detrás de Escena Marca
              </option>
              <option value="Noticia / Comunicado">
                Noticia / Comunicado
              </option>
              <option value="Operación Santa Cruz">
                Operación Santa Cruz
              </option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-400 font-bold uppercase mb-1">
              Link del video (YouTube) *
            </label>
            <input
              type="url"
              required
              placeholder="https://youtu.be/..."
              value={postForm.video_url}
              onChange={(e) => setPostForm({
                ...postForm,
                video_url: e.target.value
              })}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
            />
          </div>

          <div>
            <label className="block text-zinc-400 font-bold uppercase mb-1">
              Descripción / Texto del post
            </label>
            <textarea
              rows="4"
              placeholder="Escribí qué pasa en el video..."
              value={postForm.description}
              onChange={(e) => setPostForm({
                ...postForm,
                description: e.target.value
              })}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-black font-black py-4 rounded-xl text-xs uppercase tracking-wider"
          >
            {loading ? 'Publicando...' : 'Publicar en Pestaña Actualidad'}
          </button>
        </form>
      )}

      {/* PESTAÑA: PRODUCTOS */}
      {tabAdmin === 'producto' && (
        <form
          onSubmit={handleSaveProduct}
          className="space-y-4 text-xs pt-2"
        >
          <div>
            <label className="block text-zinc-400 font-bold uppercase mb-1">
              Nombre del producto *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: EL LEÓN — HOODIE NEGRO"
              value={prodForm.name}
              onChange={(e) => setProdForm({
                ...prodForm,
                name: e.target.value
              })}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 font-bold uppercase mb-1">
                Subtítulo / Bajada
              </label>
              <input
                type="text"
                placeholder="Ej: BUZO OVERSIZE HEAVY COTTON"
                value={prodForm.tagline}
                onChange={(e) => setProdForm({
                  ...prodForm,
                  tagline: e.target.value
                })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-400 font-bold uppercase mb-1">
                Etiqueta de colección
              </label>
              <input
                type="text"
                value={prodForm.line}
                onChange={(e) => setProdForm({
                  ...prodForm,
                  line: e.target.value
                })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 font-bold uppercase mb-1">
                Precio total (ARS) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={prodForm.price}
                onChange={(e) => setProdForm({
                  ...prodForm,
                  price: e.target.value
                })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-400 font-bold uppercase mb-1">
                Seña (monto o 50% automático)
              </label>
              <input
                type="number"
                min="0"
                value={prodForm.deposit}
                onChange={(e) => setProdForm({
                  ...prodForm,
                  deposit: e.target.value
                })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 font-bold uppercase mb-1">
                Ruta o URL de imagen
              </label>
              <input
                type="text"
                placeholder="Ej: /imagen.png o https://..."
                value={prodForm.image}
                onChange={(e) => setProdForm({
                  ...prodForm,
                  image: e.target.value
                })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-400 font-bold uppercase mb-1">
                Talles disponibles
              </label>
              <input
                type="text"
                value={prodForm.sizes}
                onChange={(e) => setProdForm({
                  ...prodForm,
                  sizes: e.target.value
                })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 font-bold uppercase mb-1">
              Etiqueta del producto
            </label>
            <select
              value={prodForm.badge}
              onChange={(e) => setProdForm({
                ...prodForm,
                badge: e.target.value
              })}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
            >
              <option value="PREVENTA">PREVENTA</option>
              <option value="NUEVO">NUEVO</option>
              <option value="LÍNEA PERMANENTE">LÍNEA PERMANENTE</option>
            </select>
          </div>

          <div className="flex items-center gap-3 bg-zinc-900 p-3.5 rounded-xl border border-zinc-800">
            <input
              type="checkbox"
              id="is_green"
              checked={prodForm.is_green}
              onChange={(e) => setProdForm({
                ...prodForm,
                is_green: e.target.checked
              })}
              className="w-4 h-4 accent-emerald-500 rounded"
            />
            <label
              htmlFor="is_green"
              className="text-zinc-300 font-bold cursor-pointer"
            >
              ¿Es un producto verde? (100% a beneficio de Operación Santa Cruz)
            </label>
          </div>

          <div>
            <label className="block text-zinc-400 font-bold uppercase mb-1">
              Descripción de la prenda
            </label>
            <textarea
              rows="3"
              placeholder="Detalles del corte, tejido, estampado..."
              value={prodForm.description}
              onChange={(e) => setProdForm({
                ...prodForm,
                description: e.target.value
              })}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-black py-4 rounded-xl text-xs uppercase tracking-wider"
          >
            {loading ? 'Cargando...' : 'Cargar Producto en León Store'}
          </button>
        </form>
      )}

      {/* PESTAÑA: ENTRENAMIENTO */}
      {tabAdmin === 'entrenamiento' && (
        <div className="pt-2">
          <Entrenamiento />
        </div>
      )}

    </div>
  );
}
