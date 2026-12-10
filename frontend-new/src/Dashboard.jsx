import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    addFoodTrackApi,
    addNewFoodApi,
    clearAuth,
    deleteTrackItemApi,
    getAllUsersApi,
    getFoodsApi,
    getMyTrackApi,
    getMyTrackByDateApi,
    searchFoodsApi,
} from './api';
import './Dashboard.css';

function getTodayIsoDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatReadableDate(isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    if (!year || !month || !day) return isoDate;
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

function roundValue(val, decimals = 1) {
    if (!Number.isFinite(val)) return 0;
    const factor = 10 ** decimals;
    return Math.round(val * factor) / factor;
}

function getBmiInfo(heightCm, weightKg) {
    const h = Number(heightCm) / 100;
    const w = Number(weightKg);
    if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) {
        return { bmi: null, label: 'N/A', tone: 'neutral' };
    }
    const bmi = roundValue(w / (h * h), 1);
    if (bmi < 18.5) return { bmi, label: 'Underweight', tone: 'info' };
    if (bmi < 25) return { bmi, label: 'Healthy', tone: 'good' };
    if (bmi < 30) return { bmi, label: 'Overweight', tone: 'warn' };
    return { bmi, label: 'Obese', tone: 'alert' };
}

function getEstimatedCalorieTarget(age, heightCm, weightKg) {
    const a = Number(age);
    const h = Number(heightCm);
    const w = Number(weightKg);
    if (!Number.isFinite(a) || !Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) {
        return 2000;
    }
    const bmr = 10 * w + 6.25 * h - 5 * a - 78;
    return Math.max(1200, Math.round((bmr * 1.45) / 50) * 50);
}

const initialNewFood = {
    name: '',
    category: 'Indian Dishes',
    foodType: 'Vegetarian',
    image: '',
    servingSize: '100',
    servingUnit: 'g',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
    fiber: '0',
    sugar: '0',
    saturatedFat: '0',
    cholesterol: '0',
    sodium: '0',
    potassium: '0',
    vitaminC: '0',
    calcium: '0',
    iron: '0',
};

function Dashboard({ user }) {
    const navigate = useNavigate();

    const userId = user?._id || user?.id;
    const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
    const userAge = user?.age ?? user?.Age;
    const userHeight = user?.height;
    const userWeight = user?.weight;

    const [activeTab, setActiveTab] = useState('overview');
    const [selectedDate, setSelectedDate] = useState(getTodayIsoDate);
    const [foods, setFoods] = useState([]);
    const [foodsLoading, setFoodsLoading] = useState(true);
    const [foodsError, setFoodsError] = useState('');

    const [trackedItems, setTrackedItems] = useState([]);
    const [trackLoading, setTrackLoading] = useState(true);
    const [trackError, setTrackError] = useState('');

    const [allHistory, setAllHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState('');

    const [adminUsers, setAdminUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [usersError, setUsersError] = useState('');

    const [newFood, setNewFood] = useState(initialNewFood);
    const [addingFood, setAddingFood] = useState(false);
    const [addFoodError, setAddFoodError] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [quantities, setQuantities] = useState({});
    const [expandedFoodId, setExpandedFoodId] = useState(null);
    const [trackingFoodId, setTrackingFoodId] = useState(null);
    const [removingTrackId, setRemovingTrackId] = useState(null);
    const [toast, setToast] = useState(null);

    const handleSessionFailure = useCallback((err) => {
        if (err?.status === 401) {
            clearAuth();
            navigate('/login', { replace: true });
            return true;
        }
        return false;
    }, [navigate]);

    function showToast(type, message) {
        setToast({ type, message });
        setTimeout(() => {
            setToast((current) => (current?.message === message ? null : current));
        }, 3200);
    }

    const loadFoods = useCallback(async (queryText = '') => {
        setFoodsLoading(true);
        setFoodsError('');
        try {
            const trimmed = queryText.trim();
            const data = trimmed
                ? await searchFoodsApi(trimmed)
                : await getFoodsApi();
            const list = Array.isArray(data) ? data : [];
            setFoods(list);
            setQuantities((prev) => {
                const next = { ...prev };
                for (const item of list) {
                    if (next[item._id] === undefined) {
                        next[item._id] = String(item.servingSize || 100);
                    }
                }
                return next;
            });
        } catch (err) {
            if (!handleSessionFailure(err)) {
                setFoodsError(err.message || 'Failed to load foods from server.');
            }
        } finally {
            setFoodsLoading(false);
        }
    }, [handleSessionFailure]);

    const loadTrackedByDate = useCallback(async (dateIso) => {
        if (!userId) return;
        setTrackLoading(true);
        setTrackError('');
        try {
            const data = await getMyTrackByDateApi(userId, dateIso);
            setTrackedItems(Array.isArray(data) ? data : []);
        } catch (err) {
            if (!handleSessionFailure(err)) {
                setTrackError(err.message || 'Failed to load your food log.');
            }
        } finally {
            setTrackLoading(false);
        }
    }, [userId, handleSessionFailure]);

    const loadAllHistory = useCallback(async () => {
        if (!userId) return;
        setHistoryLoading(true);
        setHistoryError('');
        try {
            const data = await getMyTrackApi(userId);
            const entries = Array.isArray(data) ? data : [];
            // /mytrack/:id returns foodId as a plain id (not populated), so resolve it from the foods catalog
            let catalog = foods;
            if (entries.some((entry) => typeof entry.foodId === 'string') && catalog.length === 0) {
                const allFoods = await getFoodsApi();
                catalog = Array.isArray(allFoods) ? allFoods : [];
            }
            const byId = new Map(catalog.map((item) => [item._id, item]));
            setAllHistory(
                entries.map((entry) =>
                    typeof entry.foodId === 'string' && byId.has(entry.foodId)
                        ? { ...entry, foodId: byId.get(entry.foodId) }
                        : entry
                )
            );
        } catch (err) {
            if (!handleSessionFailure(err)) {
                setHistoryError(err.message || 'Failed to load tracking history.');
            }
        } finally {
            setHistoryLoading(false);
        }
    }, [userId, foods, handleSessionFailure]);

    const loadAdminUsers = useCallback(async () => {
        if (!isAdmin) return;
        setUsersLoading(true);
        setUsersError('');
        try {
            const data = await getAllUsersApi();
            setAdminUsers(Array.isArray(data) ? data : []);
        } catch (err) {
            if (!handleSessionFailure(err)) {
                setUsersError(err.message || 'Failed to load users.');
            }
        } finally {
            setUsersLoading(false);
        }
    }, [isAdmin, handleSessionFailure]);

    useEffect(() => {
        let active = true;
        getFoodsApi()
            .then((data) => {
                if (!active) return;
                const list = Array.isArray(data) ? data : [];
                setFoods(list);
                setQuantities((prev) => {
                    const next = { ...prev };
                    for (const item of list) {
                        if (next[item._id] === undefined) {
                            next[item._id] = String(item.servingSize || 100);
                        }
                    }
                    return next;
                });
            })
            .catch((err) => {
                if (!active) return;
                if (!handleSessionFailure(err)) {
                    setFoodsError(err.message || 'Failed to load foods from server.');
                }
            })
            .finally(() => {
                if (active) setFoodsLoading(false);
            });
        return () => {
            active = false;
        };
    }, [handleSessionFailure]);

    useEffect(() => {
        if (!userId) return undefined;
        let active = true;
        getMyTrackByDateApi(userId, selectedDate)
            .then((data) => {
                if (active) {
                    setTrackedItems(Array.isArray(data) ? data : []);
                }
            })
            .catch((err) => {
                if (!active) return;
                if (!handleSessionFailure(err)) {
                    setTrackError(err.message || 'Failed to load your food log.');
                }
            })
            .finally(() => {
                if (active) setTrackLoading(false);
            });
        return () => {
            active = false;
        };
    }, [userId, selectedDate, handleSessionFailure]);

    function handleTabSelect(tab) {
        setActiveTab(tab);
        if (tab === 'history') {
            loadAllHistory();
        } else if (tab === 'users' && isAdmin) {
            loadAdminUsers();
        }
    }

    function handleDateChange(nextDate) {
        const resolved = nextDate || getTodayIsoDate();
        if (resolved !== selectedDate) {
            setTrackLoading(true);
            setSelectedDate(resolved);
        }
    }

    function handleSearchSubmit(e) {
        e.preventDefault();
        loadFoods(searchQuery);
    }

    function handleClearSearch() {
        setSearchQuery('');
        setSelectedCategory('All');
        loadFoods('');
    }

    async function handleTrackFood(food) {
        const rawQty = quantities[food._id] ?? food.servingSize ?? 100;
        const parsedQty = Number(rawQty);

        if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
            showToast('error', 'Please enter a valid quantity greater than 0.');
            return;
        }

        setTrackingFoodId(food._id);
        try {
            await addFoodTrackApi({
                userId,
                foodId: food._id,
                quantity: parsedQty,
                date: selectedDate,
            });
            await loadTrackedByDate(selectedDate);
            if (activeTab === 'history') {
                await loadAllHistory();
            }
            showToast('success', `Added ${food.name} (${parsedQty}${food.servingUnit || 'g'}) to your log.`);
        } catch (err) {
            if (!handleSessionFailure(err)) {
                showToast('error', err.message || 'Failed to track food item.');
            }
        } finally {
            setTrackingFoodId(null);
        }
    }

    async function handleRemoveTrack(trackId) {
        setRemovingTrackId(trackId);
        try {
            await deleteTrackItemApi(trackId);
            setTrackedItems((prev) => prev.filter((item) => item._id !== trackId));
            setAllHistory((prev) => prev.filter((item) => item._id !== trackId));
            showToast('success', 'Removed item from your track.');
        } catch (err) {
            if (!handleSessionFailure(err)) {
                showToast('error', err.message || 'Could not remove item.');
            }
        } finally {
            setRemovingTrackId(null);
        }
    }

    async function handleCreateFood(e) {
        e.preventDefault();
        setAddFoodError('');

        if (newFood.name.trim().length < 3) {
            setAddFoodError('Food name must be at least 3 characters.');
            return;
        }
        if (!newFood.image.trim()) {
            setAddFoodError('Please provide an image URL for the food item.');
            return;
        }
        if (newFood.calories === '' || newFood.protein === '' || newFood.carbs === '' || newFood.fats === '') {
            setAddFoodError('Calories, Protein, Carbs, and Fats are required.');
            return;
        }

        setAddingFood(true);
        try {
            const payload = {
                name: newFood.name.trim(),
                category: newFood.category,
                foodType: newFood.foodType,
                image: newFood.image.trim(),
                servingSize: Number(newFood.servingSize) || 100,
                servingUnit: newFood.servingUnit.trim() || 'g',
                calories: Number(newFood.calories) || 0,
                protein: Number(newFood.protein) || 0,
                carbs: Number(newFood.carbs) || 0,
                fats: Number(newFood.fats) || 0,
                fiber: Number(newFood.fiber) || 0,
                sugar: Number(newFood.sugar) || 0,
                saturatedFat: Number(newFood.saturatedFat) || 0,
                cholesterol: Number(newFood.cholesterol) || 0,
                sodium: Number(newFood.sodium) || 0,
                potassium: Number(newFood.potassium) || 0,
                vitaminC: Number(newFood.vitaminC) || 0,
                calcium: Number(newFood.calcium) || 0,
                iron: Number(newFood.iron) || 0,
            };

            await addNewFoodApi(payload);
            setNewFood(initialNewFood);
            await loadFoods('');
            showToast('success', `"${payload.name}" added to MongoDB foods database!`);
            setActiveTab('foods');
        } catch (err) {
            if (!handleSessionFailure(err)) {
                setAddFoodError(err.message || 'Failed to add new food item.');
            }
        } finally {
            setAddingFood(false);
        }
    }

    function handleLogout() {
        clearAuth();
        navigate('/login', { replace: true });
    }

    const categories = useMemo(() => {
        const set = new Set(['All']);
        for (const item of foods) {
            if (item.category) set.add(item.category);
        }
        return Array.from(set);
    }, [foods]);

    const visibleFoods = useMemo(() => {
        if (selectedCategory === 'All') return foods;
        return foods.filter((item) => item.category === selectedCategory);
    }, [foods, selectedCategory]);

    const nutritionSummary = useMemo(() => {
        const totals = {
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
            fiber: 0,
            sugar: 0,
            sodium: 0,
            calcium: 0,
            iron: 0,
            vitaminC: 0,
        };

        for (const entry of trackedItems) {
            const food = entry.foodId;
            if (!food || typeof food !== 'object') continue;
            const baseServing = Number(food.servingSize) > 0 ? Number(food.servingSize) : 100;
            const ratio = Number(entry.quantity) / baseServing;

            totals.calories += (Number(food.calories) || 0) * ratio;
            totals.protein += (Number(food.protein) || 0) * ratio;
            totals.carbs += (Number(food.carbs) || 0) * ratio;
            totals.fats += (Number(food.fats) || 0) * ratio;
            totals.fiber += (Number(food.fiber) || 0) * ratio;
            totals.sugar += (Number(food.sugar) || 0) * ratio;
            totals.sodium += (Number(food.sodium) || 0) * ratio;
            totals.calcium += (Number(food.calcium) || 0) * ratio;
            totals.iron += (Number(food.iron) || 0) * ratio;
            totals.vitaminC += (Number(food.vitaminC) || 0) * ratio;
        }

        return {
            calories: Math.round(totals.calories),
            protein: roundValue(totals.protein),
            carbs: roundValue(totals.carbs),
            fats: roundValue(totals.fats),
            fiber: roundValue(totals.fiber),
            sugar: roundValue(totals.sugar),
            sodium: roundValue(totals.sodium),
            calcium: roundValue(totals.calcium),
            iron: roundValue(totals.iron),
            vitaminC: roundValue(totals.vitaminC),
        };
    }, [trackedItems]);

    const bmiInfo = getBmiInfo(userHeight, userWeight);
    const calorieTarget = getEstimatedCalorieTarget(userAge, userHeight, userWeight);
    const calorieProgress = Math.min(100, Math.round((nutritionSummary.calories / calorieTarget) * 100));
    const remainingCalories = calorieTarget - nutritionSummary.calories;
    const avatarInitial = (user?.name || 'N').trim().charAt(0).toUpperCase();

    const macroTotal = nutritionSummary.protein + nutritionSummary.carbs + nutritionSummary.fats;
    const proteinPct = macroTotal > 0 ? Math.round((nutritionSummary.protein / macroTotal) * 100) : 34;
    const carbsPct = macroTotal > 0 ? Math.round((nutritionSummary.carbs / macroTotal) * 100) : 33;
    const fatsPct = macroTotal > 0 ? Math.max(0, 100 - proteinPct - carbsPct) : 33;

    const ringRadius = 42;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const ringOffset = ringCircumference - (calorieProgress / 100) * ringCircumference;

    function renderFoodCatalogSection() {
        return (
            <section className="dash-card foods-section">
                <div className="foods-header">
                    <div>
                        <span className="card-eyebrow">Nutrition Database</span>
                        <h2>Food Search &amp; Track</h2>
                    </div>

                    <form className="search-bar-form" onSubmit={handleSearchSubmit}>
                        <div className="search-input-wrap">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <circle cx="11" cy="11" r="8" />
                                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search foods (e.g., Apple, Oats, Idli)..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <button type="submit" className="search-btn">Search</button>
                        {(searchQuery || selectedCategory !== 'All') && (
                            <button type="button" className="reset-btn" onClick={handleClearSearch}>
                                Reset
                            </button>
                        )}
                    </form>
                </div>

                {categories.length > 1 && (
                    <div className="category-pills">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                                onClick={() => setSelectedCategory(cat)}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                )}

                {foodsLoading ? (
                    <div className="section-state">Loading foods from MongoDB...</div>
                ) : foodsError ? (
                    <div className="section-state error">{foodsError}</div>
                ) : visibleFoods.length === 0 ? (
                    <div className="section-state empty">
                        {searchQuery.trim()
                            ? `No food items matched "${searchQuery.trim()}".`
                            : isAdmin
                                ? 'No food items in MongoDB yet. Use "Add Food" in the header to add foods!'
                                : 'No food items found in your MongoDB foods collection yet.'}
                    </div>
                ) : (
                    <div className="food-grid">
                        {visibleFoods.map((food) => {
                            const isExpanded = expandedFoodId === food._id;
                            const qtyVal = quantities[food._id] ?? String(food.servingSize || 100);

                            return (
                                <article key={food._id} className="food-card">
                                    <div className="food-card-media">
                                        {food.image ? (
                                            <img
                                                src={food.image}
                                                alt={food.name}
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                }}
                                            />
                                        ) : null}
                                        <div className="food-media-badges">
                                            <span className="food-cat-badge">{food.category}</span>
                                            {(food.foodType || food.foodtype) && (
                                                <span className="food-type-badge">{food.foodType || food.foodtype}</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="food-card-body">
                                        <div className="food-title-row">
                                            <h3>{food.name}</h3>
                                            <span className="serving-label">
                                                per {food.servingSize || 100}{food.servingUnit || 'g'}
                                            </span>
                                        </div>

                                        <div className="food-calorie-line">
                                            <strong>{food.calories}</strong> kcal
                                        </div>

                                        <div className="food-macros-row">
                                            <div><span>Protein</span><b>{food.protein}g</b></div>
                                            <div><span>Carbs</span><b>{food.carbs}g</b></div>
                                            <div><span>Fats</span><b>{food.fats}g</b></div>
                                            <div><span>Fiber</span><b>{food.fiber}g</b></div>
                                        </div>

                                        <button
                                            type="button"
                                            className="details-toggle-btn"
                                            onClick={() => setExpandedFoodId(isExpanded ? null : food._id)}
                                        >
                                            {isExpanded ? 'Hide micronutrients ▲' : 'View micronutrients ▼'}
                                        </button>

                                        {isExpanded && (
                                            <div className="food-micro-grid">
                                                <span>Sugar: <b>{food.sugar}g</b></span>
                                                <span>Sat. Fat: <b>{food.saturatedFat}g</b></span>
                                                <span>Cholesterol: <b>{food.cholesterol}mg</b></span>
                                                <span>Sodium: <b>{food.sodium}mg</b></span>
                                                <span>Potassium: <b>{food.potassium}mg</b></span>
                                                <span>Vitamin C: <b>{food.vitaminC}mg</b></span>
                                                <span>Calcium: <b>{food.calcium}mg</b></span>
                                                <span>Iron: <b>{food.iron}mg</b></span>
                                            </div>
                                        )}

                                        <div className="food-track-controls">
                                            <div className="qty-input-wrap">
                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="any"
                                                    value={qtyVal}
                                                    onChange={(e) =>
                                                        setQuantities((prev) => ({
                                                            ...prev,
                                                            [food._id]: e.target.value,
                                                        }))
                                                    }
                                                    aria-label={`Quantity for ${food.name}`}
                                                />
                                                <span>{food.servingUnit || 'g'}</span>
                                            </div>
                                            <button
                                                type="button"
                                                className="track-add-btn"
                                                onClick={() => handleTrackFood(food)}
                                                disabled={trackingFoodId === food._id}
                                            >
                                                {trackingFoodId === food._id ? 'Adding...' : '+ Track Food'}
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        );
    }

    return (
        <div className="dash-shell">
            {/* Attractive Header with Role-Aware Navigation */}
            <header className="dash-navbar">
                <div className="dash-header-inner">
                    <div className="dash-brand">
                        <div className="dash-logo-mark" aria-hidden="true">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                            </svg>
                        </div>
                        <div>
                            <div className="dash-brand-row">
                                <span className="dash-brand-name">Nutrify</span>
                                <span className={`role-badge ${isAdmin ? 'admin' : 'user'}`}>
                                    {isAdmin ? 'ADMIN' : 'MEMBER'}
                                </span>
                            </div>
                            <span className="dash-brand-tag">Track • Plan • Live Healthy</span>
                        </div>
                    </div>

                    <nav className="dash-header-nav" aria-label="Dashboard Navigation">
                        <button
                            type="button"
                            className={`header-nav-btn ${activeTab === 'overview' ? 'active' : ''}`}
                            onClick={() => handleTabSelect('overview')}
                        >
                            Overview
                        </button>
                        <button
                            type="button"
                            className={`header-nav-btn ${activeTab === 'foods' ? 'active' : ''}`}
                            onClick={() => handleTabSelect('foods')}
                        >
                            Food Catalog
                        </button>
                        <button
                            type="button"
                            className={`header-nav-btn ${activeTab === 'history' ? 'active' : ''}`}
                            onClick={() => handleTabSelect('history')}
                        >
                            My Track History
                        </button>
                        {isAdmin && (
                            <>
                                <button
                                    type="button"
                                    className={`header-nav-btn admin-tab ${activeTab === 'addfood' ? 'active' : ''}`}
                                    onClick={() => handleTabSelect('addfood')}
                                >
                                    + Add New Food
                                </button>
                                <button
                                    type="button"
                                    className={`header-nav-btn admin-tab ${activeTab === 'users' ? 'active' : ''}`}
                                    onClick={() => handleTabSelect('users')}
                                >
                                    Users
                                </button>
                            </>
                        )}
                    </nav>

                    <div className="dash-nav-actions">
                        <div className="dash-user-chip">
                            <span className="dash-avatar">{avatarInitial}</span>
                            <div className="dash-user-meta">
                                <strong>{user?.name}</strong>
                                <span>{user?.email}</span>
                            </div>
                        </div>
                        <button type="button" className="logout-btn" onClick={handleLogout}>
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <polyline points="16 17 21 12 16 7" />
                                <line x1="21" y1="12" x2="9" y2="12" />
                            </svg>
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </header>

            {toast && (
                <div className={`dash-toast ${toast.type}`} role="status">
                    {toast.message}
                </div>
            )}

            <main className="dash-content">
                {activeTab === 'overview' && (
                    <>
                        {/* Welcome & Calorie Ring */}
                        <section className="dash-hero-grid">
                            <div className="dash-card hero-welcome-card">
                                <div className="hero-top-row">
                                    <div className="hero-badge">
                                        {isAdmin ? 'Admin & Nutrition Workspace' : 'Personal Nutrition Workspace'}
                                    </div>
                                    {isAdmin && (
                                        <button
                                            type="button"
                                            className="quick-admin-btn"
                                            onClick={() => setActiveTab('addfood')}
                                        >
                                            + Add Food to DB
                                        </button>
                                    )}
                                </div>

                                <h1>Welcome back, {user?.name}</h1>
                                <p className="hero-copy">
                                    Monitor your daily calorie target, macro balance, and healthy meals synced directly with MongoDB.
                                </p>

                                <div className="profile-metrics-row">
                                    <div className="metric-tile">
                                        <span className="metric-label">Age</span>
                                        <strong className="metric-value">{userAge ?? '—'} <small>yrs</small></strong>
                                    </div>
                                    <div className="metric-tile">
                                        <span className="metric-label">Height</span>
                                        <strong className="metric-value">{userHeight ?? '—'} <small>cm</small></strong>
                                    </div>
                                    <div className="metric-tile">
                                        <span className="metric-label">Weight</span>
                                        <strong className="metric-value">{userWeight ?? '—'} <small>kg</small></strong>
                                    </div>
                                    <div className="metric-tile">
                                        <span className="metric-label">BMI Index</span>
                                        <strong className="metric-value">
                                            {bmiInfo.bmi ?? '—'}
                                            <span className={`bmi-badge ${bmiInfo.tone}`}>{bmiInfo.label}</span>
                                        </strong>
                                    </div>
                                </div>
                            </div>

                            <div className="dash-card calorie-card">
                                <div className="card-header-row">
                                    <div>
                                        <span className="card-eyebrow">Calories Tracking</span>
                                        <h2>{formatReadableDate(selectedDate)}</h2>
                                    </div>
                                    <input
                                        type="date"
                                        className="date-picker-input"
                                        value={selectedDate}
                                        onChange={(e) => handleDateChange(e.target.value)}
                                        aria-label="Select tracking date"
                                    />
                                </div>

                                <div className="calorie-ring-layout">
                                    <div className="calorie-ring-wrap">
                                        <svg className="calorie-ring" width="108" height="108" viewBox="0 0 108 108">
                                            <circle className="ring-bg" cx="54" cy="54" r={ringRadius} />
                                            <circle
                                                className={`ring-fg ${remainingCalories < 0 ? 'over' : ''}`}
                                                cx="54"
                                                cy="54"
                                                r={ringRadius}
                                                strokeDasharray={ringCircumference}
                                                strokeDashoffset={ringOffset}
                                            />
                                        </svg>
                                        <div className="ring-center-text">
                                            <strong>{calorieProgress}%</strong>
                                            <span>of goal</span>
                                        </div>
                                    </div>

                                    <div className="calorie-stats-side">
                                        <div className="calorie-main">
                                            <span className="calorie-big">{nutritionSummary.calories}</span>
                                            <span className="calorie-unit">/ {calorieTarget} kcal est.</span>
                                        </div>
                                        <span className={`calorie-remaining ${remainingCalories < 0 ? 'over' : ''}`}>
                                            {remainingCalories >= 0
                                                ? `${remainingCalories} kcal remaining today`
                                                : `${Math.abs(remainingCalories)} kcal over target`}
                                        </span>
                                        <div className="macro-ratio-bar" title="Macro distribution">
                                            <span style={{ width: `${proteinPct}%` }} className="seg-protein" />
                                            <span style={{ width: `${carbsPct}%` }} className="seg-carbs" />
                                            <span style={{ width: `${fatsPct}%` }} className="seg-fats" />
                                        </div>
                                    </div>
                                </div>

                                <div className="macro-summary-grid">
                                    <div className="macro-pill">
                                        <span>Protein</span>
                                        <strong>{nutritionSummary.protein}g</strong>
                                    </div>
                                    <div className="macro-pill">
                                        <span>Carbs</span>
                                        <strong>{nutritionSummary.carbs}g</strong>
                                    </div>
                                    <div className="macro-pill">
                                        <span>Fats</span>
                                        <strong>{nutritionSummary.fats}g</strong>
                                    </div>
                                    <div className="macro-pill">
                                        <span>Fiber</span>
                                        <strong>{nutritionSummary.fiber}g</strong>
                                    </div>
                                </div>

                                <div className="micro-strip">
                                    <span>Sugar: <b>{nutritionSummary.sugar}g</b></span>
                                    <span>Sodium: <b>{nutritionSummary.sodium}mg</b></span>
                                    <span>Calcium: <b>{nutritionSummary.calcium}mg</b></span>
                                    <span>Iron: <b>{nutritionSummary.iron}mg</b></span>
                                    <span>Vit C: <b>{nutritionSummary.vitaminC}mg</b></span>
                                </div>
                            </div>
                        </section>

                        {/* Daily Food Tracking Log */}
                        <section className="dash-card tracked-section">
                            <div className="section-title-row">
                                <div>
                                    <span className="card-eyebrow">Food Tracking Section</span>
                                    <h2>Tracked Foods ({trackedItems.length})</h2>
                                </div>
                                <span className="date-pill">{formatReadableDate(selectedDate)}</span>
                            </div>

                            {trackLoading ? (
                                <div className="section-state">Loading your food track from MongoDB...</div>
                            ) : trackError ? (
                                <div className="section-state error">{trackError}</div>
                            ) : trackedItems.length === 0 ? (
                                <div className="section-state empty">
                                    No foods logged for {formatReadableDate(selectedDate)} yet. Pick any item from the Food Search &amp; Track section below.
                                </div>
                            ) : (
                                <div className="tracked-list">
                                    {trackedItems.map((entry) => {
                                        const food = entry.foodId;
                                        const baseServing = Number(food?.servingSize) > 0 ? Number(food.servingSize) : 100;
                                        const ratio = Number(entry.quantity) / baseServing;
                                        const itemCalories = food ? Math.round((Number(food.calories) || 0) * ratio) : 0;
                                        const itemProtein = food ? roundValue((Number(food.protein) || 0) * ratio) : 0;
                                        const itemCarbs = food ? roundValue((Number(food.carbs) || 0) * ratio) : 0;
                                        const itemFats = food ? roundValue((Number(food.fats) || 0) * ratio) : 0;

                                        return (
                                            <div key={entry._id} className="tracked-item-row">
                                                <div className="tracked-item-info">
                                                    <div className="tracked-thumb">
                                                        {food?.image ? (
                                                            <img
                                                                src={food.image}
                                                                alt={food?.name || 'Tracked food'}
                                                                onError={(e) => {
                                                                    e.currentTarget.style.display = 'none';
                                                                }}
                                                            />
                                                        ) : (
                                                            <span>🥗</span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h3>{food?.name || 'Food Item'}</h3>
                                                        <p>
                                                            Logged: <strong>{entry.quantity}{food?.servingUnit || 'g'}</strong>
                                                            {food?.category ? ` • ${food.category}` : ''}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="tracked-item-macros">
                                                    <span className="cal-badge">{itemCalories} kcal</span>
                                                    <span>P: {itemProtein}g</span>
                                                    <span>C: {itemCarbs}g</span>
                                                    <span>F: {itemFats}g</span>
                                                    <button
                                                        type="button"
                                                        className="remove-track-btn"
                                                        onClick={() => handleRemoveTrack(entry._id)}
                                                        disabled={removingTrackId === entry._id}
                                                        aria-label={`Remove ${food?.name || 'food item'}`}
                                                    >
                                                        {removingTrackId === entry._id ? '...' : 'Remove'}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        {renderFoodCatalogSection()}
                    </>
                )}

                {activeTab === 'foods' && renderFoodCatalogSection()}

                {activeTab === 'history' && (
                    <section className="dash-card">
                        <div className="section-title-row">
                            <div>
                                <span className="card-eyebrow">All Tracked Meals</span>
                                <h2>My Nutrition History ({allHistory.length})</h2>
                            </div>
                            <button type="button" className="reset-btn" onClick={loadAllHistory}>
                                Refresh
                            </button>
                        </div>

                        {historyLoading ? (
                            <div className="section-state">Loading your full tracking history...</div>
                        ) : historyError ? (
                            <div className="section-state error">{historyError}</div>
                        ) : allHistory.length === 0 ? (
                            <div className="section-state empty">
                                You haven&apos;t tracked any foods yet. Head to Food Catalog to log your first meal!
                            </div>
                        ) : (
                            <div className="tracked-list">
                                {allHistory.map((entry) => {
                                    const food = entry.foodId;
                                    const baseServing = Number(food?.servingSize) > 0 ? Number(food.servingSize) : 100;
                                    const ratio = Number(entry.quantity) / baseServing;
                                    const itemCalories = food ? Math.round((Number(food.calories) || 0) * ratio) : 0;

                                    return (
                                        <div key={entry._id} className="tracked-item-row">
                                            <div className="tracked-item-info">
                                                <div className="tracked-thumb">
                                                    {food?.image ? (
                                                        <img
                                                            src={food.image}
                                                            alt={food?.name || 'Tracked food'}
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = 'none';
                                                            }}
                                                        />
                                                    ) : (
                                                        <span>🥗</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <h3>{food?.name || 'Food Item'}</h3>
                                                    <p>
                                                        Date: <strong>{entry.date}</strong> • Quantity: <strong>{entry.quantity}{food?.servingUnit || 'g'}</strong>
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="tracked-item-macros">
                                                <span className="cal-badge">{itemCalories} kcal</span>
                                                <button
                                                    type="button"
                                                    className="remove-track-btn"
                                                    onClick={() => handleRemoveTrack(entry._id)}
                                                    disabled={removingTrackId === entry._id}
                                                >
                                                    {removingTrackId === entry._id ? '...' : 'Remove'}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {activeTab === 'addfood' && isAdmin && (
                    <section className="dash-card admin-form-card">
                        <div className="section-title-row">
                            <div>
                                <span className="card-eyebrow">Admin Only • POST /addDish</span>
                                <h2>Add New Dish to Database</h2>
                            </div>
                            <span className="role-badge admin">ADMIN ACCESS</span>
                        </div>

                        {addFoodError && (
                            <div className="status-banner error" role="alert">
                                {addFoodError}
                            </div>
                        )}

                        <form className="admin-food-form" onSubmit={handleCreateFood}>
                            <div className="admin-form-grid">
                                <div className="admin-field">
                                    <label htmlFor="food-name">Food Name *</label>
                                    <input
                                        id="food-name"
                                        type="text"
                                        placeholder="e.g., Paneer Tikka"
                                        value={newFood.name}
                                        onChange={(e) => setNewFood({ ...newFood, name: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-category">Category *</label>
                                    <select
                                        id="food-category"
                                        value={newFood.category}
                                        onChange={(e) => setNewFood({ ...newFood, category: e.target.value })}
                                    >
                                        <option value="Indian Dishes">Indian Dishes</option>
                                        <option value="Fruits">Fruits</option>
                                        <option value="Grains">Grains</option>
                                        <option value="Vegetables">Vegetables</option>
                                        <option value="Nuts">Nuts</option>
                                        <option value="Protein">Protein</option>
                                        <option value="Diary">Diary</option>
                                    </select>
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-type">Food Type *</label>
                                    <select
                                        id="food-type"
                                        value={newFood.foodType}
                                        onChange={(e) => setNewFood({ ...newFood, foodType: e.target.value })}
                                    >
                                        <option value="Vegetarian">Vegetarian</option>
                                        <option value="Non-Vegetarian">Non-Vegetarian</option>
                                    </select>
                                </div>

                                <div className="admin-field admin-field-span2">
                                    <label htmlFor="food-image">Image URL *</label>
                                    <input
                                        id="food-image"
                                        type="url"
                                        placeholder="https://example.com/food.jpg"
                                        value={newFood.image}
                                        onChange={(e) => setNewFood({ ...newFood, image: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-serving-size">Serving Size *</label>
                                    <input
                                        id="food-serving-size"
                                        type="number"
                                        min="1"
                                        value={newFood.servingSize}
                                        onChange={(e) => setNewFood({ ...newFood, servingSize: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-serving-unit">Serving Unit *</label>
                                    <input
                                        id="food-serving-unit"
                                        type="text"
                                        placeholder="g / ml / piece"
                                        value={newFood.servingUnit}
                                        onChange={(e) => setNewFood({ ...newFood, servingUnit: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-calories">Calories (kcal) *</label>
                                    <input
                                        id="food-calories"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.calories}
                                        onChange={(e) => setNewFood({ ...newFood, calories: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-protein">Protein (g) *</label>
                                    <input
                                        id="food-protein"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.protein}
                                        onChange={(e) => setNewFood({ ...newFood, protein: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-carbs">Carbs (g) *</label>
                                    <input
                                        id="food-carbs"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.carbs}
                                        onChange={(e) => setNewFood({ ...newFood, carbs: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-fats">Fats (g) *</label>
                                    <input
                                        id="food-fats"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.fats}
                                        onChange={(e) => setNewFood({ ...newFood, fats: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-fiber">Fiber (g)</label>
                                    <input
                                        id="food-fiber"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.fiber}
                                        onChange={(e) => setNewFood({ ...newFood, fiber: e.target.value })}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-sugar">Sugar (g)</label>
                                    <input
                                        id="food-sugar"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.sugar}
                                        onChange={(e) => setNewFood({ ...newFood, sugar: e.target.value })}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-satfat">Saturated Fat (g)</label>
                                    <input
                                        id="food-satfat"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.saturatedFat}
                                        onChange={(e) => setNewFood({ ...newFood, saturatedFat: e.target.value })}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-chol">Cholesterol (mg)</label>
                                    <input
                                        id="food-chol"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.cholesterol}
                                        onChange={(e) => setNewFood({ ...newFood, cholesterol: e.target.value })}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-sodium">Sodium (mg)</label>
                                    <input
                                        id="food-sodium"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.sodium}
                                        onChange={(e) => setNewFood({ ...newFood, sodium: e.target.value })}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-potassium">Potassium (mg)</label>
                                    <input
                                        id="food-potassium"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.potassium}
                                        onChange={(e) => setNewFood({ ...newFood, potassium: e.target.value })}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-vitc">Vitamin C (mg)</label>
                                    <input
                                        id="food-vitc"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.vitaminC}
                                        onChange={(e) => setNewFood({ ...newFood, vitaminC: e.target.value })}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-calcium">Calcium (mg)</label>
                                    <input
                                        id="food-calcium"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.calcium}
                                        onChange={(e) => setNewFood({ ...newFood, calcium: e.target.value })}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label htmlFor="food-iron">Iron (mg)</label>
                                    <input
                                        id="food-iron"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={newFood.iron}
                                        onChange={(e) => setNewFood({ ...newFood, iron: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="admin-form-actions">
                                <button type="submit" className="search-btn" disabled={addingFood}>
                                    {addingFood ? 'Saving to MongoDB...' : 'Save New Food'}
                                </button>
                                <button
                                    type="button"
                                    className="reset-btn"
                                    onClick={() => setNewFood(initialNewFood)}
                                >
                                    Clear Form
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {activeTab === 'users' && isAdmin && (
                    <section className="dash-card">
                        <div className="section-title-row">
                            <div>
                                <span className="card-eyebrow">Admin Only • GET /users</span>
                                <h2>Registered Users ({adminUsers.length})</h2>
                            </div>
                            <button type="button" className="reset-btn" onClick={loadAdminUsers}>
                                Refresh
                            </button>
                        </div>

                        {usersLoading ? (
                            <div className="section-state">Loading registered users...</div>
                        ) : usersError ? (
                            <div className="section-state error">{usersError}</div>
                        ) : adminUsers.length === 0 ? (
                            <div className="section-state empty">No users found in MongoDB.</div>
                        ) : (
                            <div className="users-table-wrap">
                                <table className="users-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Age</th>
                                            <th>Height</th>
                                            <th>Weight</th>
                                            <th>Role</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {adminUsers.map((u) => (
                                            <tr key={u._id}>
                                                <td><strong>{u.name}</strong></td>
                                                <td>{u.email}</td>
                                                <td>{u.age ?? u.Age ?? '—'} yrs</td>
                                                <td>{u.height ?? '—'} cm</td>
                                                <td>{u.weight ?? '—'} kg</td>
                                                <td>
                                                    <span className={`role-badge ${String(u.role || '').toLowerCase() === 'admin' ? 'admin' : 'user'}`}>
                                                        {(u.role || 'User').toUpperCase()}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                )}
            </main>
        </div>
    );
}

export default Dashboard;
