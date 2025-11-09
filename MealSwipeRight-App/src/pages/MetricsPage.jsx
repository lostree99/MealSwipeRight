import { useEffect, useMemo, useState } from 'react';
import './MetricsPage.css';

const estimateOneRepMax = (weight, reps) => {
  if (!weight || !reps) return 0;
  return Math.round(weight * (1 + reps / 30));
};

const computeWorkoutVolume = (workout) => {
  if (!workout?.exercises) return 0;
  return workout.exercises.reduce((workoutSum, exercise) => {
    return (
      workoutSum +
      exercise.sets?.reduce((setSum, set) => {
        const volume = Number(set.volume) || (Number(set.weight) || 0) * (Number(set.reps) || 0);
        return setSum + volume;
      }, 0) || 0
    );
  }, 0);
};

function MetricsPage({ likedFoods, gymData }) {
  const [totalCalories, setTotalCalories] = useState(0);
  const [recentLikedFoods, setRecentLikedFoods] = useState([]);

  useEffect(() => {
    const calories = likedFoods.reduce((sum, food) => {
      const cal = parseInt(food.calories, 10) || 0;
      return sum + cal;
    }, 0);
    setTotalCalories(calories);
    setRecentLikedFoods(likedFoods.slice(-5).reverse());
  }, [likedFoods]);

  const workouts = gymData?.workouts || [];
  const benchHistory = gymData?.benchPress?.length ? gymData.benchPress : [];
  const squatHistory = gymData?.squat?.length ? gymData.squat : [];

  const totalWorkoutVolume = useMemo(() => {
    return workouts.reduce((sum, workout) => sum + computeWorkoutVolume(workout), 0);
  }, [workouts]);

  const totalSetsLogged = useMemo(() => {
    return workouts.reduce(
      (sum, workout) =>
        sum +
        workout.exercises?.reduce((exerciseSum, exercise) => exerciseSum + (exercise.sets?.length || 0), 0) || 0,
      0
    );
  }, [workouts]);

  const lastWorkout = workouts.length ? workouts[workouts.length - 1] : null;
  const lastWorkoutVolume = lastWorkout ? computeWorkoutVolume(lastWorkout) : 0;

  const weeklyVolume = useMemo(() => {
    const now = new Date();
    return workouts.reduce((sum, workout) => {
      const workoutDate = new Date(workout.completedAt || workout.date);
      if (now - workoutDate <= 7 * 24 * 60 * 60 * 1000) {
        return sum + computeWorkoutVolume(workout);
      }
      return sum;
    }, 0);
  }, [workouts]);

  const getMaxWeight = (exerciseData) => {
    if (!exerciseData || exerciseData.length === 0) return 0;
    return Math.max(...exerciseData.map((entry) => Number(entry.weight) || 0));
  };

  const getBestOneRepMax = (exerciseData) => {
    if (!exerciseData || exerciseData.length === 0) return 0;
    return Math.max(...exerciseData.map((entry) => estimateOneRepMax(entry.weight, entry.reps)));
  };

  const benchMax = getMaxWeight(benchHistory);
  const squatMax = getMaxWeight(squatHistory);
  const benchOneRM = getBestOneRepMax(benchHistory);
  const squatOneRM = getBestOneRepMax(squatHistory);
  const benchTrend = benchHistory.slice(-6);

  return (
    <div className="metrics-page">
      <div className="metrics-hero">
        <div className="metrics-title">
          <h1>Performance Dashboard</h1>
          <p>Stay on top of your nutrition and training trends—Macrofactor inspired visuals included.</p>
        </div>
        <div className="hero-stats">
          <div className="hero-card">
            <span className="hero-label">Total liked calories</span>
            <strong>{totalCalories.toLocaleString()} kcal</strong>
          </div>
          <div className="hero-card">
            <span className="hero-label">Workouts logged</span>
            <strong>{workouts.length}</strong>
          </div>
          <div className="hero-card">
            <span className="hero-label">Weekly training volume</span>
            <strong>{weeklyVolume.toLocaleString()} lbs</strong>
          </div>
        </div>
      </div>

      <div className="metrics-content">
        <section className="metric-section">
          <div className="section-header">
            <h2>Food insights</h2>
            <span>{likedFoods.length} favorites saved</span>
          </div>
          <div className="metric-grid">
            <div className="metric-card primary">
              <span className="metric-label">Liked calories total</span>
              <strong>{totalCalories.toLocaleString()} kcal</strong>
            </div>
            <div className="metric-card secondary">
              <span className="metric-label">Average per meal</span>
              <strong>
                {likedFoods.length
                  ? Math.round(totalCalories / likedFoods.length).toLocaleString()
                  : 0}{' '}
                kcal
              </strong>
            </div>
            <div className="metric-card tertiary">
              <span className="metric-label">Foods liked</span>
              <strong>{likedFoods.length}</strong>
            </div>
          </div>

          <div className="recent-foods">
            <h3>Recently liked</h3>
            {recentLikedFoods.length > 0 ? (
              <div className="recent-foods-list">
                {recentLikedFoods.map((food, index) => (
                  <div key={index} className="recent-food-item">
                    <div>
                      <span className="food-name">{food.name}</span>
                      <span className="food-location">{food.location}</span>
                    </div>
                    <span className="food-calories">{food.calories || '—'} kcal</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No liked foods yet. Start swiping to see your favorites here.</p>
              </div>
            )}
          </div>
        </section>

        <section className="metric-section">
          <div className="section-header">
            <h2>Training overview</h2>
            <span>{totalSetsLogged} total sets</span>
          </div>
          <div className="metric-grid">
            <div className="metric-card contrast">
              <span className="metric-label">Lifetime volume</span>
              <strong>{totalWorkoutVolume.toLocaleString()} lbs</strong>
            </div>
            <div className="metric-card">
              <span className="metric-label">Last session volume</span>
              <strong>{lastWorkoutVolume.toLocaleString()} lbs</strong>
              {lastWorkout && (
                <span className="metric-subtext">
                  {new Date(lastWorkout.completedAt || lastWorkout.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              )}
            </div>
            <div className="metric-card">
              <span className="metric-label">Exercises tracked</span>
              <strong>
                {workouts.reduce((sum, workout) => sum + (workout.exercises?.length || 0), 0)}
              </strong>
            </div>
          </div>

          <div className="gym-stats-grid">
            <div className="gym-stat-card">
              <div className="stat-header">
                <h3>Bench press</h3>
                <span className="stat-pill">Best set</span>
              </div>
              <div className="stat-values">
                <strong>{benchMax} lbs</strong>
                <span className="sub">1RM est. {benchOneRM} lbs</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${Math.min(100, (benchOneRM / 315) * 100)}%` }} />
              </div>
            </div>
            <div className="gym-stat-card">
              <div className="stat-header">
                <h3>Squat</h3>
                <span className="stat-pill">Best set</span>
              </div>
              <div className="stat-values">
                <strong>{squatMax} lbs</strong>
                <span className="sub">1RM est. {squatOneRM} lbs</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${Math.min(100, (squatOneRM / 405) * 100)}%` }} />
              </div>
            </div>
          </div>

          <div className="trend-card">
            <div className="trend-header">
              <h3>Bench trend</h3>
              <span>Last {benchTrend.length} sessions</span>
            </div>
            {benchTrend.length > 0 ? (
              <div className="trend-graph">
                {benchTrend.map((point, index) => (
                  <div key={`${point.date}-${index}`} className="graph-bar-container">
                    <div
                      className="graph-bar"
                      style={{
                        height: `${Math.min(
                          100,
                          ((Number(point.weight) || 0) / Math.max(benchMax || 1, 1)) * 100
                        )}%`,
                      }}
                      title={`${point.weight} lbs × ${point.reps} reps`}
                    >
                      <span className="graph-value">{point.weight}</span>
                    </div>
                    <span className="graph-label">
                      {new Date(point.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>Log bench press sets in the gym tab to populate your trend.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default MetricsPage;

