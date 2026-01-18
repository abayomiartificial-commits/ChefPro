
import React, { useState, useEffect } from 'react';
import { 
  Utensils, Search, ChefHat, Clock, ChevronRight, X, CheckCircle2, RotateCcw,
  Flame, Heart, ArrowLeft, Sparkles, Zap, Crown, Info, Share2, ShoppingCart, Filter,
  Star, Bookmark
} from 'lucide-react';
import { View, Recipe, Category, UserState } from './types';
import { generateRecipesAI, generateRecipeImage, generateShoppingListAI } from './services/geminiService';

const CATEGORIES: Category[] = [
  { id: 'italiana', name: 'Italiana', icon: '🍕', color: 'bg-red-50 border-red-100 text-red-600' },
  { id: 'saludable', name: 'Saludable', icon: '🥗', color: 'bg-green-50 border-green-100 text-green-600' },
  { id: 'rapida', name: 'Rápida', icon: '⚡', color: 'bg-yellow-50 border-yellow-100 text-yellow-600' },
  { id: 'mexicana', name: 'Mexicana', icon: '🌮', color: 'bg-orange-50 border-orange-100 text-orange-600' },
  { id: 'postres', name: 'Postres', icon: '🍰', color: 'bg-pink-50 border-pink-100 text-pink-600' },
];

const DIETS = ['Ninguna', 'Vegana', 'Keto', 'Sin Gluten', 'Vegetariana', 'Paleo'];

const App: React.FC = () => {
  const [view, setView] = useState<View>(View.HOME);
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [generatedRecipes, setGeneratedRecipes] = useState<Recipe[]>([]);
  const [diet, setDiet] = useState('Ninguna');
  const [shoppingList, setShoppingList] = useState<string[]>([]);
  const [isShoppingLoading, setIsShoppingLoading] = useState(false);
  const [user, setUser] = useState<UserState>({ isPro: false, generationsLeft: 3, favorites: [] });
  const [loadingStep, setLoadingStep] = useState('');
  const [showShareToast, setShowShareToast] = useState(false);
  
  // Lista persistente de recetas favoritas (objetos completos para la demo)
  const [favoriteRecipes, setFavoriteRecipes] = useState<Recipe[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedData = params.get('recipe');
    if (sharedData) {
      try {
        const decodedRecipe = JSON.parse(atob(sharedData));
        setSelectedRecipe(decodedRecipe);
        setView(View.RECIPE);
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch (e) { console.error(e); }
    }
  }, []);

  const shareRecipe = async (recipe: Recipe) => {
    const recipeData = btoa(JSON.stringify(recipe));
    const shareUrl = `${window.location.origin}${window.location.pathname}?recipe=${recipeData}`;
    if (navigator.share) {
      try { await navigator.share({ title: recipe.title, text: `Mira esta receta de ChefAI Pro`, url: shareUrl }); }
      catch (err) { }
    } else {
      navigator.clipboard.writeText(shareUrl);
      setShowShareToast(true);
      setTimeout(() => setShowShareToast(false), 3000);
    }
  };

  const createShoppingList = async () => {
    if (!selectedRecipe) return;
    setIsShoppingLoading(true);
    const list = await generateShoppingListAI(selectedRecipe, ingredients);
    setShoppingList(list);
    setIsShoppingLoading(false);
  };

  const toggleFavorite = (recipe: Recipe) => {
    const isFavorited = user.favorites.includes(recipe.id);
    if (isFavorited) {
      setUser(prev => ({ ...prev, favorites: prev.favorites.filter(id => id !== recipe.id) }));
      setFavoriteRecipes(prev => prev.filter(r => r.id !== recipe.id));
    } else {
      setUser(prev => ({ ...prev, favorites: [...prev.favorites, recipe.id] }));
      setFavoriteRecipes(prev => [...prev, recipe]);
    }
  };

  const handleGenerate = async (category?: string) => {
    if (user.generationsLeft <= 0 && !user.isPro) { setView(View.PRICING); return; }
    // If we have no ingredients but clicked a category, we might want to prompt or just fail gracefully.
    // In this app context, ingredients are required.
    if (ingredients.length === 0) {
      alert("Por favor, agrega al menos un ingrediente primero.");
      return;
    }

    setView(View.SEARCHING);
    setLoadingStep('Consultando con el oráculo culinario...');
    try {
      const recipes = await generateRecipesAI(ingredients, category, diet === 'Ninguna' ? undefined : diet);
      setLoadingStep('Generando fotografía de alta resolución...');
      const recipesWithImages = await Promise.all(recipes.map(async (r) => ({ ...r, image: await generateRecipeImage(r.title) })));
      setGeneratedRecipes(recipesWithImages);
      setUser(prev => ({ ...prev, generationsLeft: Math.max(0, prev.generationsLeft - 1) }));
      setView(View.RESULTS);
    } catch (error) { setView(View.HOME); }
  };

  const upgradeToPro = () => { setUser(prev => ({ ...prev, isPro: true, generationsLeft: 999 })); setView(View.HOME); };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center pb-32">
      {showShareToast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="text-green-400" size={20} />
          <span className="font-bold text-sm">¡Enlace copiado al portapapeles!</span>
        </div>
      )}

      <header className="w-full max-w-2xl bg-white/80 backdrop-blur-md border-b sticky top-0 z-50 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView(View.HOME)}>
          <div className="bg-orange-500 p-2.5 rounded-2xl shadow-lg shadow-orange-100 text-white"><ChefHat size={24} /></div>
          <div>
            <h1 className="text-xl font-black text-gray-900 leading-none">ChefAI <span className="text-orange-500">Pro</span></h1>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-tighter mt-1">SaaS de Cocina IA</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!user.isPro && (
            <button onClick={() => setView(View.PRICING)} className="bg-orange-500 text-white px-4 py-2 rounded-xl text-xs font-black shadow-lg shadow-orange-100 flex items-center gap-2 transition-transform hover:scale-105 active:scale-95"><Zap size={14} fill="white" /> PRO</button>
          )}
          <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 font-black border-2 border-white shadow-sm">U</div>
        </div>
      </header>

      <main className="w-full max-w-2xl px-6 py-8">
        {view === View.HOME && (
          <div className="space-y-10 animate-in fade-in duration-700">
            <section className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden">
              <div className="relative z-10">
                <span className="inline-block bg-orange-500 text-[10px] font-black uppercase px-3 py-1 rounded-full mb-4 tracking-widest">Nueva Función: Dietas IA</span>
                <h2 className="text-4xl font-extrabold mb-6 leading-tight">Transforma tus <span className="text-orange-500">sobras</span> en banquetes.</h2>
                <div className="space-y-3">
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">¿Qué dieta sigues hoy?</p>
                  <div className="flex flex-wrap gap-2">
                    {DIETS.map(d => (
                      <button key={d} onClick={() => setDiet(d)} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${diet === d ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-500/20' : 'bg-white/10 border-white/20 text-slate-300 hover:bg-white/20'}`}>{d}</button>
                    ))}
                  </div>
                </div>
              </div>
              <Sparkles className="absolute -bottom-10 -right-10 text-orange-500 opacity-20 rotate-12" size={200} />
            </section>

            {/* Nueva Sección: Categorías Populares con Animaciones */}
            <section className="animate-in slide-in-from-right duration-500 delay-100">
              <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2"><Filter size={20} className="text-orange-500" /> Inspiración por Categoría</h3>
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-6 px-6">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => handleGenerate(cat.name)}
                    className={`flex-shrink-0 flex flex-col items-center gap-3 p-5 rounded-[2rem] border-2 transition-all duration-300 group
                      ${cat.color} hover:shadow-xl hover:-translate-y-2 active:scale-95 cursor-pointer w-28`}
                  >
                    <span className="text-4xl transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6">{cat.icon}</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-center">{cat.name}</span>
                  </button>
                ))}
              </div>
            </section>

            {favoriteRecipes.length > 0 && (
              <section className="animate-in slide-in-from-left duration-500">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-black text-slate-800 flex items-center gap-2"><Star size={20} className="text-orange-500 fill-orange-500" /> Tus Guardados</h3>
                  <button className="text-xs font-bold text-slate-400 hover:text-orange-500 transition-colors uppercase tracking-widest">Ver todo</button>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-2 px-2">
                  {favoriteRecipes.map(recipe => (
                    <div key={recipe.id} onClick={() => { setSelectedRecipe(recipe); setView(View.RECIPE); }} className="flex-shrink-0 w-48 group cursor-pointer">
                      <div className="h-32 rounded-3xl overflow-hidden mb-3 shadow-md group-hover:shadow-xl transition-all">
                        <img src={recipe.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      </div>
                      <h4 className="font-bold text-slate-800 text-sm truncate">{recipe.title}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">{recipe.time} • {recipe.calories}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2"><Utensils size={20} className="text-orange-500" /> Despensa actual</h3>
              <form onSubmit={(e) => { e.preventDefault(); if (inputValue.trim()) { setIngredients([...ingredients, inputValue.trim()]); setInputValue(''); } }} className="relative group">
                <input type="text" placeholder="Ej: Pollo, Champiñones, Ajo..." className="w-full bg-slate-50 border-2 border-transparent rounded-2xl py-5 pl-14 pr-4 focus:bg-white focus:border-orange-500 transition-all outline-none text-slate-700 font-bold shadow-inner" value={inputValue} onChange={(e) => setInputValue(e.target.value)} />
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500" size={24} />
              </form>
              <div className="flex flex-wrap gap-2.5 mt-6 min-h-[40px]">
                {ingredients.map(ing => (
                  <span key={ing} className="bg-orange-50 text-orange-700 px-4 py-2 rounded-2xl text-sm font-bold flex items-center gap-2 border border-orange-100 animate-in zoom-in">
                    {ing}
                    <button onClick={() => setIngredients(ingredients.filter(i => i !== ing))} className="hover:text-red-500 transition-colors"><X size={16} /></button>
                  </span>
                ))}
                {ingredients.length === 0 && <p className="text-sm text-slate-400 italic">Agrega ingredientes para que la IA trabaje...</p>}
              </div>
              <button onClick={() => handleGenerate()} disabled={ingredients.length === 0} className={`w-full mt-10 py-5 rounded-2xl font-black text-xl flex items-center justify-center gap-3 transition-all shadow-2xl ${ingredients.length > 0 ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-orange-500/20 active:scale-95' : 'bg-slate-100 text-slate-300 cursor-not-allowed shadow-none'}`}>
                <Sparkles size={24} /> GENERAR RECETAS
              </button>
            </section>
          </div>
        )}

        {view === View.SEARCHING && (
          <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center animate-in zoom-in duration-300">
            <div className="relative mb-10">
              <div className="w-32 h-32 border-4 border-orange-100 border-t-orange-500 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center"><ChefHat className="text-orange-500" size={40} /></div>
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-2">Creando tu menú...</h2>
            <p className="text-slate-500 font-medium">{loadingStep}</p>
          </div>
        )}

        {view === View.RESULTS && (
          <div className="space-y-8 animate-in slide-in-from-right duration-500">
            <button onClick={() => setView(View.HOME)} className="flex items-center text-slate-500 font-bold bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100 hover:text-orange-500 transition-all active:scale-95"><ArrowLeft size={18} className="mr-2" /> Volver a edición</button>
            <h2 className="text-3xl font-black text-slate-900 leading-tight">Tu selección <span className="text-orange-500">Gourmet</span> {diet !== 'Ninguna' && <span className="text-slate-300">({diet})</span>}</h2>
            <div className="space-y-6">
              {generatedRecipes.map(recipe => (
                <div key={recipe.id} onClick={() => { setSelectedRecipe(recipe); setShoppingList([]); setView(View.RECIPE); }} className="group bg-white rounded-[2.5rem] overflow-hidden shadow-sm hover:shadow-2xl border border-slate-100 transition-all duration-300 cursor-pointer">
                  <div className="h-56 overflow-hidden relative">
                    <img src={recipe.image} alt={recipe.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                    <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-xl flex items-center gap-2 text-xs font-black shadow-xl"><Clock size={14} className="text-orange-500" /> {recipe.time}</div>
                    <div className="absolute bottom-4 left-6 text-white">
                      <p className="text-[10px] font-black uppercase tracking-widest text-orange-400 mb-1">{recipe.difficulty}</p>
                      <h3 className="text-2xl font-black">{recipe.title}</h3>
                    </div>
                  </div>
                  <div className="p-8">
                    <p className="text-slate-500 text-sm line-clamp-2 leading-relaxed mb-6">{recipe.description}</p>
                    <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                      <span className="text-xs font-black text-slate-400 flex items-center gap-2"><Flame size={16} className="text-orange-500" /> {recipe.calories}</span>
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-all"><ChevronRight size={24} /></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === View.RECIPE && selectedRecipe && (
          <div className="animate-in slide-in-from-bottom duration-700 pb-20">
            <div className="flex items-center justify-between mb-6">
              <button onClick={() => setView(generatedRecipes.length > 0 ? View.RESULTS : View.HOME)} className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg text-slate-600 border border-slate-100 hover:text-orange-500 transition-all active:scale-90"><ArrowLeft size={24} /></button>
              <div className="flex gap-3">
                <button onClick={() => shareRecipe(selectedRecipe)} className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg text-slate-600 border border-slate-100 hover:text-orange-500 transition-all active:scale-90"><Share2 size={22} /></button>
                <button onClick={() => toggleFavorite(selectedRecipe)} className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg border border-slate-100 transition-all active:scale-90">
                  <Heart size={22} className={user.favorites.includes(selectedRecipe.id) ? "text-red-500 fill-current scale-110" : "text-slate-400"} />
                </button>
              </div>
            </div>

            <div className="rounded-[3rem] overflow-hidden bg-white shadow-2xl border border-slate-100 relative">
              <div className="h-[24rem] relative">
                <img src={selectedRecipe.image} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent"></div>
              </div>
              <div className="p-10 -mt-20 relative z-10">
                <h2 className="text-4xl font-black text-slate-900 mb-8 leading-tight">{selectedRecipe.title}</h2>
                
                <div className="grid grid-cols-2 gap-4 mb-12">
                  <button onClick={createShoppingList} disabled={isShoppingLoading} className="flex flex-col items-center justify-center p-8 bg-orange-50 rounded-[2rem] border border-orange-100 group hover:bg-orange-500 transition-all active:scale-95 shadow-lg shadow-orange-500/5">
                    {isShoppingLoading ? <RotateCcw className="animate-spin text-orange-500" size={32} /> : <ShoppingCart size={32} className="text-orange-500 group-hover:text-white mb-3" />}
                    <span className="text-[10px] font-black uppercase tracking-widest text-orange-600 group-hover:text-white">Generar Lista de Compras</span>
                  </button>
                  <div className="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-[2rem] border border-slate-100 shadow-sm">
                    <Flame size={32} className="text-orange-500 mb-3" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Valor Energético</span>
                    <span className="text-lg font-black text-slate-800">{selectedRecipe.calories}</span>
                  </div>
                </div>

                {shoppingList.length > 0 && (
                  <div className="mb-12 bg-slate-900 p-8 rounded-[2.5rem] border border-slate-800 animate-in slide-in-from-top duration-500 shadow-2xl">
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="font-black text-white flex items-center gap-2 uppercase text-xs tracking-widest"><ShoppingCart size={18} className="text-orange-500"/> Lista de compras IA</h4>
                      <button onClick={() => { navigator.clipboard.writeText(`Lista: ${shoppingList.join(', ')}`); alert('¡Lista copiada!'); }} className="text-[10px] font-black text-orange-500 hover:text-white transition-colors">COPIAR TODO</button>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {shoppingList.map((item, i) => (
                        <li key={i} className="flex items-center gap-3 text-sm text-slate-300 font-bold bg-white/5 p-3 rounded-xl border border-white/5">
                          <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-12">
                  <section>
                    <h3 className="text-xl font-black text-slate-900 mb-8 border-l-4 border-orange-500 pl-4 uppercase tracking-tighter">Ingredientes</h3>
                    <ul className="space-y-4">
                      {selectedRecipe.ingredients.map((item, idx) => (
                        <li key={idx} className="p-4 bg-slate-50 rounded-2xl text-slate-700 font-bold text-sm border border-slate-100 hover:bg-white hover:shadow-md transition-all">{item}</li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-xl font-black text-slate-900 mb-8 border-l-4 border-slate-900 pl-4 uppercase tracking-tighter">Elaboración</h3>
                    <div className="space-y-8">
                      {selectedRecipe.steps.map((step, idx) => (
                        <div key={idx} className="flex gap-5 relative">
                          <div className="flex-shrink-0 w-9 h-9 bg-slate-900 text-white rounded-xl flex items-center justify-center font-black text-xs shadow-lg">{idx + 1}</div>
                          <p className="text-slate-600 leading-relaxed text-sm font-bold pt-1">{step}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>
        )}

        {view === View.PRICING && (
          <div className="max-w-sm mx-auto space-y-10 animate-in zoom-in duration-500">
            <div className="text-center">
              <div className="inline-flex p-5 bg-orange-100 rounded-3xl text-orange-500 mb-8 shadow-xl shadow-orange-100 animate-bounce"><Crown size={48} fill="currentColor" /></div>
              <h2 className="text-4xl font-black text-slate-900 mb-3">Chef Master</h2>
              <p className="text-slate-500 font-bold px-8">Únete a más de 10,000 chefs que ya usan IA para sus menús diarios.</p>
            </div>
            <div className="bg-white rounded-[3rem] p-10 border-4 border-orange-500 shadow-2xl relative overflow-hidden group">
              <div className="absolute -top-10 -left-10 w-32 h-32 bg-orange-500/10 rounded-full group-hover:scale-150 transition-transform duration-700"></div>
              <h3 className="text-2xl font-black mb-2 relative z-10">Plan Ilimitado</h3>
              <div className="flex items-baseline gap-1 mb-10 relative z-10"><span className="text-5xl font-black">$9.99</span><span className="text-slate-400 font-black uppercase text-xs">/mes</span></div>
              <ul className="space-y-6 mb-12 relative z-10">
                <li className="flex items-center gap-4 font-bold text-slate-700"><div className="bg-green-100 p-1 rounded-full"><CheckCircle2 size={18} className="text-green-500" /></div> Recetas IA Ilimitadas</li>
                <li className="flex items-center gap-4 font-bold text-slate-700"><div className="bg-green-100 p-1 rounded-full"><CheckCircle2 size={18} className="text-green-500" /></div> Fotografía Gourmet 4K</li>
                <li className="flex items-center gap-4 font-bold text-slate-700"><div className="bg-green-100 p-1 rounded-full"><CheckCircle2 size={18} className="text-green-500" /></div> Lista de Compras IA</li>
              </ul>
              <button onClick={upgradeToPro} className="w-full py-6 bg-orange-500 text-white rounded-[2rem] font-black text-xl shadow-xl hover:bg-orange-600 shadow-orange-500/20 transition-all active:scale-95 flex items-center justify-center gap-3 uppercase tracking-widest">ACTIVAR PRO <Zap size={20} fill="white"/></button>
            </div>
            <button onClick={() => setView(View.HOME)} className="w-full text-slate-400 font-bold hover:text-slate-900 transition-colors uppercase text-xs tracking-[0.2em]">Cerrar por ahora</button>
          </div>
        )}
      </main>

      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900/95 backdrop-blur-xl px-10 py-5 flex justify-between items-center w-full max-w-[90%] sm:max-w-md shadow-2xl rounded-[3rem] z-50 text-slate-400 border border-white/5">
        <button onClick={() => setView(View.HOME)} className={`transition-all ${view === View.HOME ? 'text-orange-500 scale-125' : 'hover:text-white'}`}><Search size={24} strokeWidth={3} /></button>
        <button className="relative -top-12 bg-orange-500 p-5 rounded-[2rem] text-white shadow-[0_15px_30px_rgba(249,115,22,0.4)] active:scale-90 transition-all group" onClick={() => { if (ingredients.length > 0) handleGenerate(); else setView(View.HOME); }}>
          <Sparkles size={32} className="group-hover:rotate-12 transition-transform" />
        </button>
        <button onClick={() => setView(View.PRICING)} className={`transition-all ${view === View.PRICING ? 'text-orange-500 scale-125' : 'hover:text-white'}`}><Crown size={24} strokeWidth={3} /></button>
      </nav>
    </div>
  );
};

export default App;
