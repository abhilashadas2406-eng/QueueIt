import { useEffect, useState, useCallback } from 'react';
import api from '../api/api';

function AdminDashboard() {
  const [venues, setVenues] = useState([]);
  const [queues, setQueues] = useState([]);
  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const [queueDetail, setQueueDetail] = useState(null);

  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueLocation, setNewVenueLocation] = useState('');
  const [newQueueName, setNewQueueName] = useState('');
  const [selectedVenueForQueue, setSelectedVenueForQueue] = useState('');

  const loadVenues = useCallback(async () => {
    const res = await api.get('/venues');
    setVenues(res.data);
    if (res.data.length && !selectedVenueForQueue) {
      setSelectedVenueForQueue(res.data[0]._id);
    }
  }, [selectedVenueForQueue]);

  useEffect(() => {
    loadVenues();
  }, [loadVenues]);

  useEffect(() => {
    if (!selectedVenueForQueue) return;
    api.get(`/venues/${selectedVenueForQueue}/queues`).then((res) => setQueues(res.data));
  }, [selectedVenueForQueue]);

  const loadQueueDetail = useCallback(async () => {
    if (!selectedQueueId) return;
    const res = await api.get(`/admin/queues/${selectedQueueId}`);
    setQueueDetail(res.data);
  }, [selectedQueueId]);

  // poll the selected queue's detail every 3s so multiple admins/staff stay in sync
  useEffect(() => {
    loadQueueDetail();
    const interval = setInterval(loadQueueDetail, 3000);
    return () => clearInterval(interval);
  }, [loadQueueDetail]);

  const createVenue = async (e) => {
    e.preventDefault();
    if (!newVenueName) return;
    await api.post('/venues', { name: newVenueName, location: newVenueLocation });
    setNewVenueName('');
    setNewVenueLocation('');
    loadVenues();
  };

  const createQueue = async (e) => {
    e.preventDefault();
    if (!newQueueName || !selectedVenueForQueue) return;
    await api.post('/queues', { name: newQueueName, venueId: selectedVenueForQueue });
    setNewQueueName('');
    const res = await api.get(`/venues/${selectedVenueForQueue}/queues`);
    setQueues(res.data);
  };

  const doAction = async (action) => {
    await api.patch(`/admin/queues/${selectedQueueId}/${action}`);
    loadQueueDetail();
  };

  return (
    <div className="page">
      <h1>Admin Dashboard</h1>

      <div className="admin-grid">
        <div className="admin-col">
          <h3>Create Venue</h3>
          <form onSubmit={createVenue} className="inline-form">
            <input
              placeholder="Venue name e.g. Main Cafeteria"
              value={newVenueName}
              onChange={(e) => setNewVenueName(e.target.value)}
            />
            <input
              placeholder="Location e.g. Block A"
              value={newVenueLocation}
              onChange={(e) => setNewVenueLocation(e.target.value)}
            />
            <button type="submit">Add</button>
          </form>

          <h3>Create Queue</h3>
          <form onSubmit={createQueue} className="inline-form">
            <select
              value={selectedVenueForQueue}
              onChange={(e) => setSelectedVenueForQueue(e.target.value)}
            >
              {venues.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name}
                </option>
              ))}
            </select>
            <input
              placeholder="Queue name e.g. Veg Counter"
              value={newQueueName}
              onChange={(e) => setNewQueueName(e.target.value)}
            />
            <button type="submit">Add</button>
          </form>

          <h3>Queues</h3>
          <ul className="queue-select-list">
            {queues.map((q) => (
              <li
                key={q._id}
                className={selectedQueueId === q._id ? 'active' : ''}
                onClick={() => setSelectedQueueId(q._id)}
              >
                {q.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="admin-col wide">
          {!queueDetail && <p>Select a queue on the left to manage it.</p>}
          {queueDetail && (
            <>
              <h2>{queueDetail.name}</h2>
              <p>Now serving: <strong>{queueDetail.nowServingToken ?? '—'}</strong></p>
              <p>Status: {queueDetail.isPaused ? 'Paused' : 'Active'}</p>

              <div className="control-buttons">
                <button onClick={() => doAction('serve')}>Serve Next</button>
                <button className="btn-warning" onClick={() => doAction('skip')}>
                  Skip Current
                </button>
                <button
                  className={`pause-toggle ${queueDetail.isPaused ? 'is-paused' : ''}`}
                  onClick={() => doAction('pause')}
                >
                  {queueDetail.isPaused ? 'Resume' : 'Pause'}
                </button>
                <button className="btn-danger" onClick={() => doAction('reset')}>
                  Reset Queue
                </button>
              </div>

              <h3>Waiting List</h3>
              <table className="queue-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Name</th>
                    <th>Status</th>
                    <th>Joined At</th>
                  </tr>
                </thead>
                <tbody>
                  {queueDetail.entries.map((entry) => (
                    <tr key={entry.tokenNumber}>
                      <td>{entry.tokenNumber}</td>
                      <td>{entry.userId?.name || 'Unknown'}</td>
                      <td>{entry.status}</td>
                      <td>{new Date(entry.joinedAt).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                  {queueDetail.entries.length === 0 && (
                    <tr>
                      <td colSpan="4">No one has joined yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;