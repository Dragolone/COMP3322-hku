(() => {
  const state = {
    departures: [],
    arrivals: [],
    airportMap: new Map(),
    context: 'departure',
    searchTerm: '',
    loading: false
  };

  const elements = {
    currentDate: document.getElementById('current-date'),
    viewToggle: document.getElementById('view-toggle'),
    departureLabel: document.getElementById('departure-label'),
    arrivalLabel: document.getElementById('arrival-label'),
    reloadBtn: document.getElementById('reload-btn'),
    resetBtn: document.getElementById('reset-btn'),
    searchInput: document.getElementById('search-input'),
    sectionTitle: document.getElementById('section-title'),
    sectionSubtitle: document.getElementById('section-subtitle'),
    statusMessage: document.getElementById('status-message'),
    flightGrid: document.getElementById('flight-grid')
  };

  function getTodayString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatTodayDisplay() {
    const today = new Date();
    return today.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  function timeToMinutes(timeText) {
    if (!timeText || !/^\d{2}:\d{2}$/.test(timeText)) return -1;
    const [hh, mm] = timeText.split(':').map(Number);
    return hh * 60 + mm;
  }

  function getCurrentMinutes() {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }

  function buildAirportMap(iataList) {
    const map = new Map();
    iataList.forEach((airport) => {
      if (airport && airport.iata_code) {
        map.set(String(airport.iata_code).toUpperCase(), airport);
      }
    });
    return map;
  }

  function airportDisplayFromCodes(codes) {
    const cleanCodes = Array.isArray(codes) ? codes : [];
    const parts = cleanCodes.map((code) => {
      const airport = state.airportMap.get(String(code).toUpperCase());
      if (!airport) return code;
      const municipality = airport.municipality || code;
      const name = airport.name || code;
      return `${municipality} (${name})`;
    });
    return parts.join(', ');
  }

  function flattenFlights(dataset, type) {
    const records = [];

    (Array.isArray(dataset) ? dataset : []).forEach((dayBlock) => {
      const scheduleDate = dayBlock?.date || '';
      const list = Array.isArray(dayBlock?.list) ? dayBlock.list : [];

      list.forEach((item, index) => {
        const routeCodes = type === 'departure' ? item.destination : item.origin;
        const routeText = airportDisplayFromCodes(routeCodes);
        const flightNumbers = (Array.isArray(item.flight) ? item.flight : [])
          .map((flight) => flight?.no)
          .filter(Boolean)
          .join('   ');

        records.push({
          id: `${type}-${scheduleDate}-${item.time || 'na'}-${index}`,
          type,
          scheduleDate,
          time: item.time || '',
          flightNumbers,
          routeText,
          terminal: item.terminal || '',
          aisle: item.aisle || '',
          gate: item.gate || '',
          stand: item.stand || '',
          hall: item.hall || '',
          belt: item.baggage || '',
          status: item.status || '',
          searchText: `${routeText} ${flightNumbers}`.toLowerCase(),
          sortValue: buildSortValue(scheduleDate, item.time || '')
        });
      });
    });

    records.sort((a, b) => a.sortValue - b.sortValue);
    return records;
  }

  function buildSortValue(scheduleDate, timeText) {
    const today = getTodayString();
    const timeMinutes = timeToMinutes(timeText);
    if (scheduleDate === today) return timeMinutes;

    const scheduleDateObj = new Date(`${scheduleDate}T00:00:00`);
    const todayObj = new Date(`${today}T00:00:00`);
    const diffDays = Math.round((scheduleDateObj - todayObj) / 86400000);
    return diffDays * 1440 + timeMinutes;
  }

  function getVisibleFlights() {
    const source = state.context === 'departure' ? state.departures : state.arrivals;
    if (state.searchTerm) {
      return source.filter((flight) => flight.searchText.includes(state.searchTerm.toLowerCase()));
    }

    const nowMinutes = getCurrentMinutes();
    const upcoming = source.filter((flight) => flight.sortValue >= nowMinutes);
    return upcoming.slice(0, 20);
  }

  function setContext(context) {
    state.context = context;
    state.searchTerm = '';
    elements.searchInput.value = '';
    updateToggleVisual();
    render();
  }

  function updateToggleVisual() {
    const isArrival = state.context === 'arrival';
    elements.viewToggle.classList.toggle('arrival', isArrival);
    elements.viewToggle.setAttribute('aria-pressed', String(isArrival));
    elements.departureLabel.classList.toggle('active', !isArrival);
    elements.arrivalLabel.classList.toggle('active', isArrival);
  }

  function makeRow(label, value, optional = false) {
    const row = document.createElement('p');
    row.className = `flight-row${optional ? ' optional-row' : ''}`;
    row.innerHTML = `<span class="flight-label">${label}</span> ${value || ''}`;
    return row;
  }

  function buildScheduledTimeFragment(flight) {
    const wrapper = document.createElement('span');
    const today = getTodayString();

    if (flight.scheduleDate && flight.scheduleDate !== today) {
      const dateSpan = document.createElement('span');
      dateSpan.className = 'schedule-date-highlight';
      dateSpan.textContent = flight.scheduleDate;
      wrapper.appendChild(dateSpan);
      wrapper.append(` ${flight.time}`);
    } else {
      wrapper.textContent = flight.time;
    }

    return wrapper;
  }

  function buildFlightCard(flight) {
    const card = document.createElement('article');
    card.className = 'flight-card';

    const routeLabel = flight.type === 'departure' ? 'Destination (Airport):' : 'Origin (Airport):';
    card.appendChild(makeRow(routeLabel, flight.routeText));
    card.appendChild(makeRow('Flight No.:', flight.flightNumbers));

    const timeRow = document.createElement('p');
    timeRow.className = 'flight-row';
    const label = document.createElement('span');
    label.className = 'flight-label';
    label.textContent = 'Scheduled Time:';
    timeRow.appendChild(label);
    timeRow.append(' ');
    timeRow.appendChild(buildScheduledTimeFragment(flight));
    card.appendChild(timeRow);

    if (flight.type === 'departure') {
      card.appendChild(makeRow('Terminal:', `${flight.terminal}    Aisle: ${flight.aisle}    Gate: ${flight.gate}`, true));
    } else {
      card.appendChild(makeRow('Parking Stand:', `${flight.stand}    Hall: ${flight.hall}    Belt: ${flight.belt}`, true));
    }

    card.appendChild(makeRow('Status:', flight.status, true));

    if (window.innerWidth <= 799) {
      card.classList.add('mobile-collapsed');
      card.addEventListener('click', () => {
        card.classList.toggle('mobile-collapsed');
      });
    }

    return card;
  }

  function render() {
    const flights = getVisibleFlights();
    const titleBase = state.context === 'departure' ? 'Departure Information' : 'Arrival Information';
    elements.sectionTitle.textContent = titleBase;
    elements.sectionSubtitle.textContent = state.searchTerm
      ? `(Search: ${state.searchTerm})`
      : '(Next TWENTY flights)';

    elements.flightGrid.innerHTML = '';
    elements.statusMessage.hidden = true;

    if (state.loading) {
      elements.statusMessage.hidden = false;
      elements.statusMessage.textContent = 'Loading latest flight information...';
      return;
    }

    if (!flights.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = state.searchTerm
        ? 'No matching flights found in the current context.'
        : 'No upcoming flights available for the current view.';
      elements.flightGrid.appendChild(empty);
      return;
    }

    flights.forEach((flight) => {
      elements.flightGrid.appendChild(buildFlightCard(flight));
    });
  }

  async function loadData() {
    state.loading = true;
    render();

    try {
      const today = getTodayString();
      const departureUrl = `flight.php?date=${today}&lang=en&cargo=false&arrival=false`;
      const arrivalUrl = `flight.php?date=${today}&lang=en&cargo=false&arrival=true`;

      const [iataResponse, departureResponse, arrivalResponse] = await Promise.all([
        fetch('iata.json'),
        fetch(departureUrl),
        fetch(arrivalUrl)
      ]);

      if (!iataResponse.ok || !departureResponse.ok || !arrivalResponse.ok) {
        throw new Error('Failed to fetch required data files.');
      }

      const [iataData, departureData, arrivalData] = await Promise.all([
        iataResponse.json(),
        departureResponse.json(),
        arrivalResponse.json()
      ]);

      state.airportMap = buildAirportMap(iataData);
      state.departures = flattenFlights(departureData, 'departure');
      state.arrivals = flattenFlights(arrivalData, 'arrival');
      state.context = 'departure';
      state.searchTerm = '';
      elements.searchInput.value = '';
      updateToggleVisual();
    } catch (error) {
      elements.statusMessage.hidden = false;
      elements.statusMessage.textContent = `Error: ${error.message}`;
      elements.flightGrid.innerHTML = '';
    } finally {
      state.loading = false;
      render();
    }
  }

  function bindEvents() {
    elements.viewToggle.addEventListener('click', () => {
      setContext(state.context === 'departure' ? 'arrival' : 'departure');
    });

    elements.reloadBtn.addEventListener('click', () => {
      loadData();
    });

    elements.resetBtn.addEventListener('click', () => {
      state.searchTerm = '';
      elements.searchInput.value = '';
      render();
    });

    elements.searchInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      const value = elements.searchInput.value.trim();
      if (!value) return;
      state.searchTerm = value;
      render();
    });

    window.addEventListener('resize', render);
  }

  function init() {
    elements.currentDate.textContent = formatTodayDisplay();
    updateToggleVisual();
    bindEvents();
    loadData();
  }

  init();
})();
