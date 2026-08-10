import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';

function QueueJoinPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [myToken, setMyToken] = useState(null);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  // check localStorage in case they already joined and refreshed the page
  useEffect(() => {
    const saved = localStorage.getItem(`token_for_${id}`);
    if (saved) setMyToken(Number(saved));
  }, [id]);

  const fetchStatus = useCallback(async () => {
    try {
      const params = myToken ? { token: myToken } : {};
      const res = await api.get(`/queues/${id}/status`, { params });
      setStatus(res.data);
    } catch (err) {
      console.log(err);
    }
  }, [id, myToken]);

  // poll every 4 seconds - not using websockets to keep this simple
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 4000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  const handleJoin = async () => {
    setJoining(true);
    setError('');
    try {
      const res = await api.post(`/queues/${id}/join`);
      setMyToken(res.data.tokenNumber);
      localStorage.setItem(`token_for_${id}`, res.data.tokenNumber);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login');
        return;
      }
      // already in queue case - backend returns their existing token
      if (err.response?.data?.tokenNumber) {
        setMyToken(err.response.data.tokenNumber);
        localStorage.setItem(`token_for_${id}`, err.response.data.tokenNumber);
      } else {
        setError(err.response?.data?.message || 'Could not join queue');
      }
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = async () => {
    try {
      await api.delete(`/queues/${id}/leave`);
      localStorage.removeItem(`token_for_${id}`);
      setMyToken(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not leave queue');
    }
  };

  if (!status) return <p className="center-text">Loading queue...</p>;

  const isNearFront =
    status.myStatus?.position && status.myStatus.position <= 3 && status.myStatus.status === 'waiting';

  return (
    <div className="page">
      <h1>{status.name}</h1>
      {error && <p className="error-text">{error}</p>}

      <div className="status-card">
        <p>Now serving token: <strong>{status.nowServingToken ?? '—'}</strong></p>
        <p>People waiting: <strong>{status.queueLength}</strong></p>
        {status.isPaused && <p className="warning-text">This queue is currently paused by the admin.</p>}
      </div>

      {!myToken && (
        <button onClick={handleJoin} disabled={joining || status.isPaused}>
          {joining ? 'Joining...' : 'Join Queue'}
        </button>
      )}

      {myToken && status.myStatus && (
        <div className={`my-status-card ${isNearFront ? 'near-front' : ''}`}>
          <h2>Your token: {status.myStatus.tokenNumber}</h2>
          {status.myStatus.status === 'waiting' && (
            <>
              <p>Position in line: {status.myStatus.position}</p>
              <p>Estimated wait: ~{Math.round(status.myStatus.eta / 60)} min</p>
              {isNearFront && <p className="near-front-text">You're almost up! Be ready.</p>}
              <button className="btn-secondary" onClick={handleLeave}>
                Leave Queue
              </button>
            </>
          )}
          {status.myStatus.status === 'served' && <p>You've been served. Thanks!</p>}
          {status.myStatus.status === 'skipped' && (
            <>
              <p>You were skipped for not responding.</p>
              <button onClick={handleJoin}>Rejoin (I'm here now)</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default QueueJoinPage;
