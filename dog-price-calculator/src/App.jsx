import './App.css'
import { useEffect, useMemo, useState } from 'react'

const REQUESTS_STORAGE_KEY = 'dog_boarding_requests_v1'
const ADMIN_PASSWORD = 'mom-admin'

function calculateStayPricing(startDate, endDate, numberOfDogs) {
  const start = new Date(startDate)
  const end = new Date(endDate)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { error: 'Please enter a valid start and end date.' }
  }

  const diffMs = end - start
  if (diffMs < 0) {
    return { error: 'The end date must be after the start date.' }
  }

  const totalHours = diffMs / (1000 * 60 * 60)
  const days = Math.floor(totalHours / 24)
  const hours = Math.round(totalHours % 24)

  let partialDayPrice = 0
  if (hours > 0 && hours <= 5) {
    partialDayPrice = 50
  } else if (hours > 5) {
    partialDayPrice = 60
  }

  const singleDogPrice = partialDayPrice + days * 70
  const additionalDogs = Math.max(0, numberOfDogs - 1)
  const totalPrice = singleDogPrice + additionalDogs * (singleDogPrice / 2)

  let dayPrice = days * 70
  for (let i = 0; i < additionalDogs; i += 1) {
    dayPrice += days * 35
  }

  let hourPrice = partialDayPrice
  if (hours > 0 && hours <= 5) {
    hourPrice += additionalDogs * 25
  } else if (hours > 5) {
    hourPrice += additionalDogs * 30
  }

  return {
    days,
    hours,
    dayPrice,
    hourPrice,
    totalPrice,
    error: '',
  }
}

function toLocalDateTimeInputValue(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleString()
}

function App() {
  const now = toLocalDateTimeInputValue()

  const [activePage, setActivePage] = useState('book')
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminPasswordInput, setAdminPasswordInput] = useState('')
  const [adminError, setAdminError] = useState('')

  const [requests, setRequests] = useState([])
  const [bookingSuccessMessage, setBookingSuccessMessage] = useState('')

  const [formState, setFormState] = useState({
    startDate: now,
    endDate: now,
    numDogs: '1',
    ownerName: '',
    ownerPhone: '',
    ownerEmail: '',
    dogNames: '',
    notes: '',
  })

  const [legacyDateOne, setLegacyDateOne] = useState(now)
  const [legacyDateTwo, setLegacyDateTwo] = useState(now)
  const [legacyNumDogsInput, setLegacyNumDogsInput] = useState('1')
  const [legacyResult, setLegacyResult] = useState(null)

  useEffect(() => {
    const raw = localStorage.getItem(REQUESTS_STORAGE_KEY)
    if (!raw) {
      return
    }

    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        setRequests(parsed)
      }
    } catch {
      setRequests([])
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(requests))
  }, [requests])

  const bookingPricing = useMemo(
    () =>
      calculateStayPricing(
        formState.startDate,
        formState.endDate,
        Number(formState.numDogs || 1),
      ),
    [formState.startDate, formState.endDate, formState.numDogs],
  )

  const acceptedRequests = useMemo(
    () =>
      requests
        .filter((request) => request.status === 'accepted')
        .sort((a, b) => new Date(a.startDate) - new Date(b.startDate)),
    [requests],
  )

  const pendingRequests = useMemo(
    () => requests.filter((request) => request.status === 'pending'),
    [requests],
  )

  function updateForm(field, value) {
    setFormState((current) => ({ ...current, [field]: value }))
  }

  function handleBookingSubmit(event) {
    event.preventDefault()
    setBookingSuccessMessage('')

    if (bookingPricing.error) {
      return
    }

    if (!formState.ownerName.trim() || !formState.ownerPhone.trim() || !formState.ownerEmail.trim()) {
      return
    }

    const request = {
      id: Date.now(),
      startDate: formState.startDate,
      endDate: formState.endDate,
      numDogs: Number(formState.numDogs),
      ownerName: formState.ownerName.trim(),
      ownerPhone: formState.ownerPhone.trim(),
      ownerEmail: formState.ownerEmail.trim(),
      dogNames: formState.dogNames.trim(),
      notes: formState.notes.trim(),
      totalPrice: bookingPricing.totalPrice,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }

    setRequests((current) => [request, ...current])
    setBookingSuccessMessage('Your stay request was submitted. We will review it shortly.')
    setFormState({
      startDate: now,
      endDate: now,
      numDogs: '1',
      ownerName: '',
      ownerPhone: '',
      ownerEmail: '',
      dogNames: '',
      notes: '',
    })
  }

  function handleAdminLogin(event) {
    event.preventDefault()
    if (adminPasswordInput === ADMIN_PASSWORD) {
      setIsAdmin(true)
      setAdminError('')
      setActivePage('requests')
      return
    }
    setAdminError('Incorrect admin password.')
  }

  function updateRequestStatus(requestId, status) {
    setRequests((current) =>
      current.map((request) =>
        request.id === requestId ? { ...request, status, updatedAt: new Date().toISOString() } : request,
      ),
    )
  }

  function handleLegacySubmit(event) {
    event.preventDefault()
    const result = calculateStayPricing(legacyDateOne, legacyDateTwo, Number(legacyNumDogsInput || 1))
    setLegacyResult(result)
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div>
          <h1>Happy Tails Boarding</h1>
          <p>Book dog stays, track requests, and manage your calendar.</p>
        </div>
        <div className="tab-row">
          <button type="button" className={activePage === 'book' ? 'active' : ''} onClick={() => setActivePage('book')}>
            Book a Stay
          </button>
          <button type="button" className={activePage === 'legacy' ? 'active' : ''} onClick={() => setActivePage('legacy')}>
            Legacy Calculator
          </button>
          {isAdmin && (
            <button
              type="button"
              className={activePage === 'requests' ? 'active' : ''}
              onClick={() => setActivePage('requests')}
            >
              Requests
            </button>
          )}
        </div>
      </header>

      {activePage === 'book' && (
        <main className="page-grid">
          <section className="card">
            <h2>Request a Dog Stay</h2>
            <p>Enter your dates and owner details, then submit your boarding request.</p>

            <form className="form-grid" onSubmit={handleBookingSubmit}>
              <label>
                Visit start
                <input
                  type="datetime-local"
                  value={formState.startDate}
                  onChange={(event) => updateForm('startDate', event.target.value)}
                  required
                />
              </label>

              <label>
                Visit end
                <input
                  type="datetime-local"
                  value={formState.endDate}
                  onChange={(event) => updateForm('endDate', event.target.value)}
                  required
                />
              </label>

              <label>
                Number of dogs
                <input
                  type="number"
                  min="1"
                  value={formState.numDogs}
                  onChange={(event) => updateForm('numDogs', event.target.value)}
                  required
                />
              </label>

              <label>
                Owner name
                <input
                  type="text"
                  value={formState.ownerName}
                  onChange={(event) => updateForm('ownerName', event.target.value)}
                  required
                />
              </label>

              <label>
                Owner phone
                <input
                  type="tel"
                  value={formState.ownerPhone}
                  onChange={(event) => updateForm('ownerPhone', event.target.value)}
                  required
                />
              </label>

              <label>
                Owner email
                <input
                  type="email"
                  value={formState.ownerEmail}
                  onChange={(event) => updateForm('ownerEmail', event.target.value)}
                  required
                />
              </label>

              <label>
                Dog names
                <input
                  type="text"
                  placeholder="Example: Daisy, Max"
                  value={formState.dogNames}
                  onChange={(event) => updateForm('dogNames', event.target.value)}
                />
              </label>

              <label>
                Notes for caregiver
                <textarea
                  rows="3"
                  value={formState.notes}
                  onChange={(event) => updateForm('notes', event.target.value)}
                />
              </label>

              <button className="primary-btn" type="submit">
                Submit Request
              </button>
            </form>

            {bookingSuccessMessage && <p className="success-message">{bookingSuccessMessage}</p>}
          </section>

          <section className="card">
            <h2>Price estimate</h2>
            {bookingPricing.error ? (
              <p className="error-message">{bookingPricing.error}</p>
            ) : (
              <div className="price-box">
                <p>
                  <strong>Total Price:</strong> ${bookingPricing.totalPrice}
                </p>
                <p>Days: {bookingPricing.days} (${bookingPricing.dayPrice})</p>
                <p>Hours: {bookingPricing.hours} (${bookingPricing.hourPrice})</p>
              </div>
            )}

            <hr />

            <h3>Admin Access</h3>
            {!isAdmin ? (
              <form className="admin-login" onSubmit={handleAdminLogin}>
                <label>
                  Admin password
                  <input
                    type="password"
                    value={adminPasswordInput}
                    onChange={(event) => setAdminPasswordInput(event.target.value)}
                    placeholder="Enter password"
                  />
                </label>
                <button type="submit">Open Requests</button>
                {adminError && <p className="error-message">{adminError}</p>}
              </form>
            ) : (
              <div>
                <p>Admin mode is active.</p>
                <button type="button" onClick={() => setActivePage('requests')}>
                  Go to Requests
                </button>
              </div>
            )}
          </section>
        </main>
      )}

      {activePage === 'requests' && isAdmin && (
        <main className="page-grid">
          <section className="card">
            <h2>Pending Requests ({pendingRequests.length})</h2>
            {pendingRequests.length === 0 && <p>No pending requests right now.</p>}
            {pendingRequests.map((request) => (
              <article className="request-card" key={request.id}>
                <p>
                  <strong>{request.ownerName}</strong> — {request.numDogs} dog(s)
                </p>
                <p>
                  {formatDate(request.startDate)} to {formatDate(request.endDate)}
                </p>
                <p>Total: ${request.totalPrice}</p>
                <p>Dog names: {request.dogNames || 'N/A'}</p>
                <p>Phone: {request.ownerPhone}</p>
                <p>Email: {request.ownerEmail}</p>
                {request.notes && <p>Notes: {request.notes}</p>}
                <div className="button-row">
                  <button type="button" onClick={() => updateRequestStatus(request.id, 'accepted')}>
                    Accept
                  </button>
                  <button type="button" onClick={() => updateRequestStatus(request.id, 'declined')}>
                    Decline
                  </button>
                </div>
              </article>
            ))}
          </section>

          <section className="card">
            <h2>Dog Calendar (Accepted Stays)</h2>
            {acceptedRequests.length === 0 && <p>No accepted stays yet.</p>}
            <div className="calendar-list">
              {acceptedRequests.map((request) => (
                <article className="calendar-item" key={request.id}>
                  <h3>{request.ownerName}</h3>
                  <p>
                    <strong>Stay:</strong> {formatDate(request.startDate)} – {formatDate(request.endDate)}
                  </p>
                  <p>
                    <strong>Dogs:</strong> {request.numDogs} ({request.dogNames || 'Names not provided'})
                  </p>
                </article>
              ))}
            </div>
          </section>
        </main>
      )}

      {activePage === 'legacy' && (
        <main className="legacy-page">
          <section className="card">
            <h2>Legacy Doggy Daycare Price Calculator</h2>
            <p>This is your original calculator, kept as a side page.</p>

            <form className="form-grid" onSubmit={handleLegacySubmit}>
              <label>
                Number of pets staying
                <input
                  type="number"
                  min="1"
                  value={legacyNumDogsInput}
                  onChange={(event) => setLegacyNumDogsInput(event.target.value)}
                />
              </label>

              <label>
                Start date/time
                <input
                  type="datetime-local"
                  value={legacyDateOne}
                  onChange={(event) => setLegacyDateOne(event.target.value)}
                />
              </label>

              <label>
                End date/time
                <input
                  type="datetime-local"
                  value={legacyDateTwo}
                  onChange={(event) => setLegacyDateTwo(event.target.value)}
                />
              </label>

              <button className="primary-btn" type="submit">
                Calculate
              </button>
            </form>

            {legacyResult?.error && <p className="error-message">{legacyResult.error}</p>}

            {legacyResult && !legacyResult.error && (
              <div className="price-box">
                <p>
                  <strong>Total Price:</strong> ${legacyResult.totalPrice}
                </p>
                <p>Days: {legacyResult.days} (${legacyResult.dayPrice})</p>
                <p>Hours: {legacyResult.hours} (${legacyResult.hourPrice})</p>
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  )
}

export default App
