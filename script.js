// Konfigurasi URL API
const API_CALORIES = 'https://cal.otwdochub.my.id/index.php/calculate';
const API_RECIPES = 'https://recipes.otwdochub.my.id/recipes'; 

document.getElementById('inputBahan').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') { analisisMakanan(); }
});

async function analisisMakanan() {
    const inputField = document.getElementById('inputBahan');
    const btn = document.getElementById('btnHitung');
    const spinner = document.querySelector('.loading-spinner');
    const iconSearch = document.querySelector('.icon-search');
    const hasilArea = document.getElementById('hasilArea');
    
    const input = inputField.value;

    if (!input) return alert("Ups! Kulkasnya kosong? Isi dulu bahannya dong!");

    btn.disabled = true;
    spinner.style.display = 'inline-block';
    iconSearch.style.display = 'none';
    hasilArea.style.display = 'none';

    try {
        const response = await fetch(API_CALORIES, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-KEY': 'nutriplate'
            },
            body: JSON.stringify({ ingredients: input.split(',').map(s => s.trim()) })
        });

        if (!response.ok) throw new Error('Gagal menghubungi Microservice NutriPlate');
        const result = await response.json();

        document.getElementById('totalKalori').innerText = result.total_calories;
        
        const statusBadge = document.getElementById('statusKalori');
        if(result.total_calories > 800) {
            statusBadge.innerText = "High Energy 🔥";
            statusBadge.className = "mt-3 badge bg-white text-danger px-3 py-2 rounded-pill shadow-sm";
        } else {
            statusBadge.innerText = "Diet Friendly 🥗";
            statusBadge.className = "mt-3 badge bg-white text-success px-3 py-2 rounded-pill shadow-sm";
        }

        const tbody = document.getElementById('tabelBreakdown');
        tbody.innerHTML = ''; 
        result.breakdown.forEach(item => {
            let color = item.cal > 100 ? 'text-danger' : 'text-dark';
            let badge = item.cal === 0 ? '<span class="badge bg-secondary ms-2">Unknown</span>' : '';
            tbody.innerHTML += `
                <tr>
                    <td class="align-middle text-capitalize">${item.food} ${badge}</td>
                    <td class="text-end fw-bold ${color}">${item.cal} kcal
                    <span class="text-muted fw-normal" style="font-size: 0.75rem;">/ 100g</span></td>
                </tr>`;
        });

        hasilArea.style.display = 'block';

        await cariResepTeman(input, result.total_calories);

    } catch (error) {
        console.error(error);
        alert("Terjadi kesalahan: " + error.message);
    } finally {
        btn.disabled = false;
        spinner.style.display = 'none';
        iconSearch.style.display = 'inline-block';
    }
}

async function cariResepTeman(bahanInput, totalKalori) {
    const recipeCardBody = document.getElementById('recipeCardBody');
    
    recipeCardBody.innerHTML = `
        <div id="resepArea" class="alert alert-light border-dashed text-center py-4">
            <div class="spinner-border text-success mb-2" role="status"></div>
            <p class="text-muted mb-0 small">Menghubungi Chef Tetangga...</p>
        </div>
    `;

    try {
        const response = await fetch(API_RECIPES, {
            method: 'GET',
            headers: { 'X-API-KEY': 'belin123', 'Content-Type': 'application/json' }
        });

        if (!response.ok) throw new Error("Gagal akses API Resep");
        const semuaResep = await response.json();

        const bahanUser = bahanInput.toLowerCase().split(',').map(s => s.trim());
        const resepCocok = semuaResep.filter(resep => {
            if(!resep.matched_ingredients) return false;
            const bahanResep = resep.matched_ingredients.toLowerCase();
            return bahanUser.some(b => bahanResep.includes(b));
        });

        if (resepCocok.length === 0) {
            recipeCardBody.innerHTML = `
                <div class="text-center py-3 text-muted">
                    <i class="fas fa-search mb-2 fs-3 opacity-25"></i>
                    <p>Yah, belum ada resep yang cocok untuk <strong>${bahanInput}</strong>.</p>
                </div>
            `;
        } else {
            let htmlResep = '<div class="row g-3">';
            resepCocok.forEach(r => {

                htmlResep += `
                    <div class="col-md-6">
                        <div class="card h-100 border-0 shadow-sm bg-light hover-card position-relative overflow-hidden">
                            <div class="card-body">
                                <div class="mb-2">
                                    <h6 class="card-title fw-bold text-dark mb-0">🍽️ ${r.recipe_name}</h6>
                                </div>
                                
                                <hr class="my-2 opacity-25">
                                <p class="card-text small text-muted mb-0">
                                    <i class="fas fa-check-circle me-1 text-warning"></i> Bahan: ${r.matched_ingredients}
                                </p>
                            </div>
                        </div>
                    </div>
                `;
            });
            htmlResep += '</div>';
            
            const style = `<style>.hover-card:hover { transform: translateY(-3px); transition: 0.3s; background: #fff !important; border: 1px solid #2ecc71 !important; }</style>`;

            recipeCardBody.innerHTML = style + `
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <p class="text-muted small mb-0">Ditemukan <strong>${resepCocok.length}</strong> inspirasi:</p>
                </div>
                ${htmlResep}
            `;
        }

    } catch (error) {
        console.error("Error Integrasi Resep:", error);
        recipeCardBody.innerHTML = `<div class="alert alert-danger border-0 shadow-sm"><small><strong>Gagal Load Resep:</strong> ${error.message}</small></div>`;
    }
}