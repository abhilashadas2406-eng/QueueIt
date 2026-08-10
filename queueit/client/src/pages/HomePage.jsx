import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';

function HomePage() {
  const [venues, setVenues] = useState([]);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/venues')
      .then((res) => setVenues(res.data))
      .catch((err) => console.log(err))
      .finally(() => setLoading(false));
  }, []);

  const openVenue = async (venue) => {
    setSelectedVenue(venue);
    try {
      const res = await api.get(`/venues/${venue._id}/queues`);
      setQueues(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  if (loading) return <p className="center-text">Loading venues...</p>;

  return (
    <div className="page">
      <h1>QueueIt</h1>
      <p className="subtitle">Pick a location to see live queues</p>

      <div className="venue-grid">
        {venues.length === 0 && <p>No venues yet. Ask an admin to add one.</p>}
        {venues.map((v) => (
          <div
            key={v._id}
            className={`venue-card ${selectedVenue?._id === v._id ? 'active' : ''}`}
            onClick={() => openVenue(v)}
          >
            <h3>{v.name}</h3>
            <p>{v.location}</p>
            <span className="tag">{v.category}</span>
          </div>
        ))}
      </div>

      {selectedVenue && (
        <div className="queue-list">
          <h2>Queues at {selectedVenue.name}</h2>
          {queues.length === 0 && <p>No active queues here right now.</p>}
          {queues.map((q) => (
            <div key={q._id} className="queue-row">
              <div>
                <strong>{q.name}</strong>
                <p>
                  {q.entries.filter((e) => e.status === 'waiting').length} waiting
                  {q.isPaused ? ' • paused' : ''}
                </p>
              </div>
              <Link to={`/queue/${q._id}`} className="btn-small">
                Join
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HomePage;
