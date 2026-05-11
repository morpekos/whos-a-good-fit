// API FUNCTIONALITY CODED WITH HELP OF CLAUDE
const API_NINJA_KEY = '7qpsoDAZ5MSO2h2ni1QNdCtitYUvTkIUj4gNaIzT';
const PLACEHOLDER = 'placeholder.png';

let allDogs = [];

// ─── Size Label ───────────────────────────────────────────────────────────────

function getSizeLabel(min, max) {
  const avg = (parseFloat(min) + parseFloat(max)) / 2;
  if (avg <= 12)  return 'xs';
  if (avg <= 25)  return 'sm';
  if (avg <= 60)  return 'md';
  if (avg <= 100) return 'lg';
  return 'xl';
}

function scoreToPercent(score) {
  return (score / 5) * 100 + '%';
}

function getStatusDot(score) {
  if (score >= 4) return 'green-status';
  if (score >= 3) return 'yellow-status';
  return 'red-status';
}

function sheddingLabel(score) {
  if (score <= 2) return 'low';
  if (score <= 3) return 'medium';
  return 'high';
}

// ─── Fetch All Dogs ───────────────────────────────────────────────────────────

async function fetchAllDogs() {
  const dogs = [];
  let offset = 0;

  while (true) {
    const res = await fetch(`https://api.api-ninjas.com/v1/dogs?min_weight=1&offset=${offset}`, {
      headers: { 'X-Api-Key': API_NINJA_KEY }
    });
    const batch = await res.json();
    if (!batch.length) break;
    dogs.push(...batch);
    offset += 20;
  }

  return dogs;
}

// ─── Get Active Filter State ──────────────────────────────────────────────────

function getFilters() {
  const activeSizePills = [...document.querySelectorAll('#size-pills .filter-pill.active')]
    .map(p => p.textContent.trim().toLowerCase());

  const activeShedPills = [...document.querySelectorAll('#shedding-pills .filter-pill.active')]
    .map(p => p.textContent.trim().toLowerCase());

  const ranges = document.querySelectorAll('.range_container');
  const getRange = (i) => ({
    min: parseFloat(ranges[i].querySelector('.fromSlider').value),
    max: parseFloat(ranges[i].querySelector('.toSlider').value)
  });

  const checkboxes = document.querySelectorAll('.checkbox-group input[type="checkbox"]');

  return {
    sizes:             activeSizePills,
    shedding:          activeShedPills,
    energy:            getRange(0),
    trainability:      getRange(1),
    grooming:          getRange(2),
    barking:           getRange(3),
    lifespan:          getRange(4),
    goodWithStrangers: checkboxes[0].checked,
    goodWithKids:      checkboxes[1].checked,
    goodWithDogs:      checkboxes[2].checked,
  };
}

// ─── Apply Filters ────────────────────────────────────────────────────────────

function applyFilters() {
  const f = getFilters();

  console.log('Active filters:', f); // 👈 add this

  const filtered = allDogs.filter(({ dog }) => {
    const size = getSizeLabel(dog.min_weight_male, dog.max_weight_male);
    const sizeMap = { xs: 'xs', sm: 'sm', md: 'md', lg: 'lg', xl: 'xl' };

    if (f.sizes.length && !f.sizes.includes(sizeMap[size]))           return false;
    if (f.shedding.length && !f.shedding.includes(sheddingLabel(dog.shedding))) return false;

    if (dog.energy       < f.energy.min       || dog.energy       > f.energy.max)       return false;
    if (dog.trainability < f.trainability.min || dog.trainability > f.trainability.max) return false;
    if (dog.grooming     < f.grooming.min     || dog.grooming     > f.grooming.max)     return false;
    if (dog.barking      < f.barking.min      || dog.barking      > f.barking.max)      return false;

    if (dog.max_life_expectancy < f.lifespan.min || dog.min_life_expectancy > f.lifespan.max) return false;

    if (f.goodWithStrangers && dog.good_with_strangers  < 4) return false;
    if (f.goodWithKids      && dog.good_with_children   < 4) return false;
    if (f.goodWithDogs      && dog.good_with_other_dogs < 4) return false;

    return true;
  });

  renderFiltered(filtered);
}

// ─── Render Filtered Cards ────────────────────────────────────────────────────

function renderFiltered(filtered) {
  const container = document.querySelector('.results-side');
  container.innerHTML = '';

  filtered.forEach(({ dog }) => {
    const size = getSizeLabel(dog.min_weight_male, dog.max_weight_male);
    const imgSrc = dog.image_link || PLACEHOLDER;

    const card = document.createElement('button');
    card.classList.add('dog-card');
    card.setAttribute('data-modal', 'dog-modal');

    card.innerHTML = `
      <img src="${imgSrc}" alt="${dog.name}">
      <div class="dog-breed">${dog.name}</div>
      <div class="information-flex">
        <div class="size">${size}</div>
        <div>•</div>
        <div class="life-expectancy">${dog.min_life_expectancy} - ${dog.max_life_expectancy} years</div>
      </div>
    `;

    card.addEventListener('click', () => openModal(dog));
    container.appendChild(card);
  });
}

// ─── Render All Cards Initially ───────────────────────────────────────────────

function renderDogCards(dogs) {
  dogs.forEach(dog => {
    allDogs.push({ dog });
  });
  renderFiltered(allDogs);
}

// ─── Populate Modal ───────────────────────────────────────────────────────────

function openModal(dog) {
  const modal = document.getElementById('dog-modal');
  const imgSrc = dog.image_link || PLACEHOLDER;

  modal.querySelector('img').src = imgSrc;
  modal.querySelector('.modal-header').textContent = dog.name;

  const stats = [
    dog.energy,
    dog.trainability,
    dog.grooming,
    dog.barking,
  ];

  const statDivs = modal.querySelectorAll('.dog-stats > div');
  stats.forEach((score, i) => {
    statDivs[i].querySelector('.progress-bar').style.width = scoreToPercent(score);
    statDivs[i].querySelector('.progress-text:last-child').textContent = `${score}/5`;
  });

  const statusDots   = modal.querySelectorAll('.status > div:nth-child(odd)');
  const statusLabels = modal.querySelectorAll('.status > div:nth-child(even)');

  statusDots[0].className   = getStatusDot(dog.good_with_children);
  statusLabels[0].textContent = dog.good_with_children  >= 4 ? 'Great with kids'        : dog.good_with_children  >= 3 ? 'OK with kids'        : 'Not ideal for kids';

  statusDots[1].className   = getStatusDot(dog.good_with_other_dogs);
  statusLabels[1].textContent = dog.good_with_other_dogs >= 4 ? 'Great with other dogs' : dog.good_with_other_dogs >= 3 ? 'OK with other dogs' : 'Prefers being only dog';

  modal.querySelector('.top-s').textContent = `Expected Lifespan: ${dog.min_life_expectancy} - ${dog.max_life_expectancy} years`;

  modal.style.display = 'flex';
}

// ─── Wire Up Filters ──────────────────────────────────────────────────────────

function initFilters() {
  document.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      pill.classList.toggle('active');
      applyFilters();
    });
  });

  document.querySelectorAll('input[type="range"]').forEach(slider => {
    slider.addEventListener('input', applyFilters);
  });

  document.querySelectorAll('.checkbox-group input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', applyFilters);
  });
}

// ─── Modals ───────────────────────────────────────────────────────────────────

document.querySelector('[data-modal="about-modal"]').addEventListener('click', () => {
  document.getElementById('about-modal').style.display = 'flex';
});

document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      e.currentTarget.style.display = 'none';
    }
  });
});

// ─── Entry Point ──────────────────────────────────────────────────────────────

fetchAllDogs()
  .then(dogs => {
    initFilters();
    renderDogCards(dogs);
  })
  .catch(err => console.error('Error:', err));

// DUAL RANGE SLIDER
// modified from this guide: https://medium.com/@predragdavidovic10/native-dual-range-slider-html-css-javascript-91e778134816

function fillSlider(fromSlider, toSlider) {
const min     = parseFloat(toSlider.min);
const max     = parseFloat(toSlider.max);
const fromPos = (parseFloat(fromSlider.value) - min) / (max - min) * 100;
const toPos   = (parseFloat(toSlider.value)   - min) / (max - min) * 100;
toSlider.style.background = `linear-gradient(to right,
    #E5E1DA 0%, #E5E1DA ${fromPos}%,
    #c2bfb1 ${fromPos}%, #c2bfb1 ${toPos}%,
    #E5E1DA ${toPos}%, #E5E1DA 100%)`;
}

function initSlider(container) {
const fromSlider = container.querySelector('.fromSlider');
const toSlider   = container.querySelector('.toSlider');

fillSlider(fromSlider, toSlider);

fromSlider.oninput = () => {
    if (parseInt(fromSlider.value) > parseInt(toSlider.value))
    fromSlider.value = toSlider.value;
    fillSlider(fromSlider, toSlider);
};

toSlider.oninput = () => {
    if (parseInt(fromSlider.value) > parseInt(toSlider.value))
    toSlider.value = fromSlider.value;
    toSlider.style.zIndex = Number(toSlider.value) <= 0 ? 2 : 0;
    fillSlider(fromSlider, toSlider);
};
}

document.querySelectorAll('.range_container').forEach(initSlider);