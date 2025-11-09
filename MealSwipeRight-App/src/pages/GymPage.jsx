import { useEffect, useMemo, useState } from 'react';
import './GymPage.css';

const exercisePresets = [
  {
    label: 'Push',
    exercises: ['Bench Press', 'Incline Dumbbell Press', 'Overhead Press', 'Dips', 'Push Ups'],
  },
  {
    label: 'Pull',
    exercises: ['Barbell Row', 'Lat Pulldown', 'Seated Cable Row', 'Face Pull', 'Bicep Curl'],
  },
  {
    label: 'Lower Body',
    exercises: ['Back Squat', 'Front Squat', 'Romanian Deadlift', 'Leg Press', 'Walking Lunge'],
  },
  {
    label: 'Conditioning',
    exercises: ['Bike Sprints', 'Rowing Machine', 'Stair Climber', 'Treadmill Intervals'],
  },
];

const categories = ['Upper Body', 'Lower Body', 'Full Body', 'Accessory', 'Conditioning'];

const createId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const computeWorkoutSummary = (workout) => {
  if (!workout) {
    return {
      sets: 0,
      completedSets: 0,
      exercises: 0,
      volume: 0,
    };
  }

  let sets = 0;
  let completedSets = 0;
  let volume = 0;

  workout.exercises?.forEach((exercise) => {
    exercise.sets?.forEach((set) => {
      sets += 1;
      if (set.completed) {
        completedSets += 1;
      }
      volume += Number(set.volume) || (Number(set.weight) || 0) * (Number(set.reps) || 0);
    });
  });

  return {
    sets,
    completedSets,
    exercises: workout.exercises?.length || 0,
    volume,
  };
};

const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDuration = (workout) => {
  if (!workout?.startTime) return '—';
  const end = workout.completedAt ? new Date(workout.completedAt) : new Date();
  const start = new Date(workout.startTime);
  const diff = Math.max(0, end.getTime() - start.getTime());
  const minutes = Math.round(diff / 60000);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
};

function GymPage({ onWorkoutUpdate, workouts: parentWorkouts }) {
  const [workouts, setWorkouts] = useState(parentWorkouts || []);
  const [activeWorkoutId, setActiveWorkoutId] = useState(null);
  const [workoutTitle, setWorkoutTitle] = useState('');
  const [exerciseForm, setExerciseForm] = useState({ name: '', category: categories[0], notes: '' });
  const [showExerciseForm, setShowExerciseForm] = useState(false);
  const [setDrafts, setSetDrafts] = useState({});
  const [sessionNotesDraft, setSessionNotesDraft] = useState('');

  useEffect(() => {
    setWorkouts(parentWorkouts || []);
  }, [parentWorkouts]);

  useEffect(() => {
    const currentWorkout = workouts.find((w) => w.id === activeWorkoutId);
    setSessionNotesDraft(currentWorkout?.notes || '');
    setShowExerciseForm(false);
    setSetDrafts({});
  }, [activeWorkoutId, workouts]);

  const syncWorkouts = (nextWorkouts) => {
    setWorkouts(nextWorkouts);
    if (onWorkoutUpdate) {
      onWorkoutUpdate(nextWorkouts);
    }
  };

  const startNewWorkout = () => {
    if (!workoutTitle.trim()) {
      alert('Please enter a workout title');
      return;
    }

    const newWorkout = {
      id: createId(),
      title: workoutTitle.trim(),
      date: new Date().toISOString(),
      startTime: new Date().toISOString(),
      notes: '',
      exercises: [],
    };

    const next = [...workouts, newWorkout];
    syncWorkouts(next);
    setActiveWorkoutId(newWorkout.id);
    setWorkoutTitle('');
  };

  const duplicateWorkout = (workoutId) => {
    const template = workouts.find((w) => w.id === workoutId);
    if (!template) return;

    const baseTitle = template.title.replace(/\s*\(Copy\)$/i, '');
    const newWorkout = {
      id: createId(),
      title: `${baseTitle} (Copy)`,
      date: new Date().toISOString(),
      startTime: new Date().toISOString(),
      notes: template.notes || '',
      exercises: template.exercises?.map((exercise) => ({
        ...exercise,
        id: createId(),
        sets: exercise.sets?.map((set) => ({
          ...set,
          id: createId(),
        })) || [],
      })) || [],
    };

    const next = [...workouts, newWorkout];
    syncWorkouts(next);
    setActiveWorkoutId(newWorkout.id);
  };

  const updateWorkout = (workoutId, updater) => {
    const next = workouts.map((workout) => {
      if (workout.id !== workoutId) return workout;
      const updated = typeof updater === 'function' ? updater(workout) : updater;
      return { ...updated };
    });
    syncWorkouts(next);
  };

  const addExerciseToWorkout = (event) => {
    event.preventDefault();
    if (!activeWorkoutId) return;
    if (!exerciseForm.name.trim()) {
      return;
    }

    const newExercise = {
      id: createId(),
      name: exerciseForm.name.trim(),
      category: exerciseForm.category,
      notes: exerciseForm.notes?.trim() || '',
      sets: [],
    };

    updateWorkout(activeWorkoutId, (workout) => ({
      ...workout,
      exercises: [...(workout.exercises || []), newExercise],
    }));

    setExerciseForm({ name: '', category: exerciseForm.category, notes: '' });
    setShowExerciseForm(false);
  };

  const removeExercise = (workoutId, exerciseId) => {
    updateWorkout(workoutId, (workout) => ({
      ...workout,
      exercises: (workout.exercises || []).filter((exercise) => exercise.id !== exerciseId),
    }));
  };

  const openSetDraft = (exercise) => {
    const lastSet = exercise.sets?.[exercise.sets.length - 1];
    setSetDrafts((drafts) => ({
      ...drafts,
      [exercise.id]: {
        weight: lastSet?.weight ? String(lastSet.weight) : '',
        reps: lastSet?.reps ? String(lastSet.reps) : '',
        rpe: lastSet?.rpe ? String(lastSet.rpe) : '',
        rest: lastSet?.rest ? String(lastSet.rest) : '',
        notes: '',
      },
    }));
  };

  const updateSetDraft = (exerciseId, field, value) => {
    setSetDrafts((drafts) => ({
      ...drafts,
      [exerciseId]: {
        ...drafts[exerciseId],
        [field]: value,
      },
    }));
  };

  const createSetFromDraft = (exerciseId) => {
    const draft = setDrafts[exerciseId];
    if (!draft) return null;

    const weight = Number(draft.weight) || 0;
    const reps = Number(draft.reps) || 0;
    const rpe = draft.rpe ? Number(draft.rpe) : null;
    const rest = draft.rest ? Number(draft.rest) : null;

    if (weight <= 0 || reps <= 0) {
      return null;
    }

    return {
      id: createId(),
      weight,
      reps,
      rpe,
      rest,
      notes: draft.notes?.trim() || '',
      completed: true,
      volume: weight * reps,
      timestamp: new Date().toISOString(),
    };
  };

  const addSet = (workoutId, exercise) => {
    if (!setDrafts[exercise.id]) {
      openSetDraft(exercise);
      return;
    }

    const newSet = createSetFromDraft(exercise.id);
    if (!newSet) return;

    updateWorkout(workoutId, (workout) => ({
      ...workout,
      exercises: (workout.exercises || []).map((item) =>
        item.id === exercise.id
          ? {
              ...item,
              sets: [...(item.sets || []), newSet],
            }
          : item
      ),
    }));

    setSetDrafts((drafts) => {
      const { [exercise.id]: _removed, ...rest } = drafts;
      return rest;
    });
  };

  const duplicateLastSet = (workoutId, exercise) => {
    const lastSet = exercise.sets?.[exercise.sets.length - 1];
    if (!lastSet) {
      openSetDraft(exercise);
      return;
    }

    const newSet = {
      ...lastSet,
      id: createId(),
      timestamp: new Date().toISOString(),
    };

    updateWorkout(workoutId, (workout) => ({
      ...workout,
      exercises: (workout.exercises || []).map((item) =>
        item.id === exercise.id
          ? {
              ...item,
              sets: [...item.sets, newSet],
            }
          : item
      ),
    }));
  };

  const updateSetField = (workoutId, exerciseId, setId, field, rawValue) => {
    const numericFields = ['weight', 'reps', 'rpe', 'rest'];
    const value = numericFields.includes(field)
      ? rawValue === ''
        ? null
        : Number(rawValue)
      : rawValue;

    updateWorkout(workoutId, (workout) => ({
      ...workout,
      exercises: (workout.exercises || []).map((exercise) => {
        if (exercise.id !== exerciseId) return exercise;
        const existingSets = exercise.sets || [];
        const nextSets = existingSets.map((set) => {
          if (set.id !== setId) return set;
          const nextSet = {
            ...set,
            [field]: value,
          };
          const weightValue = Number(
            field === 'weight' ? value ?? nextSet.weight : nextSet.weight
          ) || 0;
          const repsValue = Number(
            field === 'reps' ? value ?? nextSet.reps : nextSet.reps
          ) || 0;
          return {
            ...nextSet,
            volume: weightValue * repsValue,
          };
        });
        return { ...exercise, sets: nextSets };
      }),
    }));
  };

  const toggleSetCompletion = (workoutId, exerciseId, setId) => {
    updateWorkout(workoutId, (workout) => ({
      ...workout,
      exercises: (workout.exercises || []).map((exercise) => {
        if (exercise.id !== exerciseId) return exercise;
        return {
          ...exercise,
          sets: (exercise.sets || []).map((set) =>
            set.id === setId
              ? { ...set, completed: !set.completed }
              : set
          ),
        };
      }),
    }));
  };

  const deleteSet = (workoutId, exerciseId, setId) => {
    updateWorkout(workoutId, (workout) => ({
      ...workout,
      exercises: (workout.exercises || []).map((exercise) =>
        exercise.id === exerciseId
          ? {
              ...exercise,
              sets: (exercise.sets || []).filter((set) => set.id !== setId),
            }
          : exercise
      ),
    }));
  };

  const finishWorkout = (workoutId) => {
    updateWorkout(workoutId, (workout) => ({
      ...workout,
      completedAt: new Date().toISOString(),
    }));
    setActiveWorkoutId(null);
  };

  const deleteWorkout = (workoutId) => {
    const next = workouts.filter((workout) => workout.id !== workoutId);
    syncWorkouts(next);
    if (activeWorkoutId === workoutId) {
      setActiveWorkoutId(null);
    }
  };

  const saveNotes = () => {
    if (!activeWorkoutId) return;
    updateWorkout(activeWorkoutId, (workout) => ({
      ...workout,
      notes: sessionNotesDraft,
    }));
  };

  const currentWorkout = workouts.find((workout) => workout.id === activeWorkoutId);

  const workoutSummary = useMemo(
    () => computeWorkoutSummary(currentWorkout),
    [currentWorkout]
  );

  const lastCompletedWorkout = useMemo(
    () => [...workouts].reverse().find((workout) => workout.completedAt),
    [workouts]
  );

  return (
    <div className="gym-page">
      <div className="gym-header">
        <div className="header-copy">
          <h1>Training Log</h1>
          <p className="header-subtitle">
            Build momentum with structured workouts inspired by Macrofactor's clean layout.
          </p>
        </div>
        {lastCompletedWorkout && (
          <div className="last-workout-card">
            <span className="last-workout-label">Last session</span>
            <strong>{lastCompletedWorkout.title}</strong>
            <span>{formatDate(lastCompletedWorkout.completedAt)}</span>
            <span>{formatDuration(lastCompletedWorkout)}</span>
          </div>
        )}
      </div>

      <div className="gym-content">
        {!activeWorkoutId ? (
          <div className="workout-dashboard">
            <div className="new-workout-card">
              <div>
                <h2>Start a new workout</h2>
                <p>Log your session with exercises, sets, RPE and notes—all in one streamlined view.</p>
              </div>
              <div className="new-workout-form">
                <input
                  type="text"
                  placeholder="Workout title (e.g., Upper, Lower, Push/Pull)"
                  value={workoutTitle}
                  onChange={(event) => setWorkoutTitle(event.target.value)}
                  onKeyDown={(event) => event.key === 'Enter' && startNewWorkout()}
                />
                <button type="button" onClick={startNewWorkout}>
                  Start session
                </button>
              </div>
            </div>

            {workouts.length > 0 && (
              <div className="workout-history">
                <div className="section-heading">
                  <h2>Past workouts</h2>
                  <span>{workouts.length} logged</span>
                </div>
                <div className="workout-list">
                  {[...workouts].reverse().map((workout) => {
                    const summary = computeWorkoutSummary(workout);
                    return (
                      <div key={workout.id} className="workout-card">
                        <div className="workout-card-header">
                          <div>
                            <h3>{workout.title}</h3>
                            <p>{formatDate(workout.completedAt || workout.date)}</p>
                          </div>
                          <div className="workout-card-actions">
                            <button type="button" onClick={() => setActiveWorkoutId(workout.id)}>
                              {workout.completedAt ? 'Review' : 'Resume'}
                            </button>
                            <button type="button" onClick={() => duplicateWorkout(workout.id)}>
                              Duplicate
                            </button>
                            <button
                              type="button"
                              className="danger"
                              onClick={() => deleteWorkout(workout.id)}
                              aria-label="Delete workout"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <div className="workout-card-summary">
                          <span>{summary.exercises} exercises</span>
                          <span>{summary.sets} sets</span>
                          <span>{summary.volume.toLocaleString()} lbs volume</span>
                          <span>{formatDuration(workout)}</span>
                        </div>
                        {workout.notes && <p className="workout-notes-preview">“{workout.notes}”</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="active-workout">
            <div className="active-workout-header">
              <div>
                <span className="pill">In progress</span>
                <h2>{currentWorkout?.title}</h2>
                <p className="timestamp">Started {formatDate(currentWorkout?.startTime)}</p>
              </div>
              <div className="active-actions">
                <button type="button" className="secondary" onClick={() => setActiveWorkoutId(null)}>
                  Close
                </button>
                <button type="button" className="primary" onClick={() => finishWorkout(activeWorkoutId)}>
                  Finish workout
                </button>
              </div>
            </div>

            <div className="workout-summary-grid">
              <div className="summary-card">
                <span className="summary-label">Total volume</span>
                <strong>{workoutSummary.volume.toLocaleString()} lbs</strong>
              </div>
              <div className="summary-card">
                <span className="summary-label">Exercises</span>
                <strong>{workoutSummary.exercises}</strong>
              </div>
              <div className="summary-card">
                <span className="summary-label">Sets completed</span>
                <strong>
                  {workoutSummary.completedSets}/{workoutSummary.sets}
                </strong>
              </div>
              <div className="summary-card">
                <span className="summary-label">Session length</span>
                <strong>{formatDuration(currentWorkout)}</strong>
              </div>
            </div>

            <div className="exercise-toolbar">
              <div className="toolbar-info">
                <h3>Exercises</h3>
                <p>Track load, reps, and RPE with quick-add controls.</p>
              </div>
              <button type="button" className="primary" onClick={() => setShowExerciseForm((value) => !value)}>
                {showExerciseForm ? 'Cancel' : 'Add exercise'}
              </button>
            </div>

            {showExerciseForm && (
              <form className="exercise-form" onSubmit={addExerciseToWorkout}>
                <div className="field-group">
                  <label htmlFor="exercise-name">Exercise name</label>
                  <input
                    id="exercise-name"
                    type="text"
                    value={exerciseForm.name}
                    onChange={(event) =>
                      setExerciseForm((form) => ({ ...form, name: event.target.value }))
                    }
                    placeholder="e.g., Bench Press"
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="field-group">
                    <label htmlFor="exercise-category">Category</label>
                    <select
                      id="exercise-category"
                      value={exerciseForm.category}
                      onChange={(event) =>
                        setExerciseForm((form) => ({ ...form, category: event.target.value }))
                      }
                    >
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field-group">
                    <label htmlFor="exercise-notes">Notes</label>
                    <input
                      id="exercise-notes"
                      type="text"
                      value={exerciseForm.notes}
                      onChange={(event) =>
                        setExerciseForm((form) => ({ ...form, notes: event.target.value }))
                      }
                      placeholder="Warm-up sets, tempo, etc."
                    />
                  </div>
                </div>
                <div className="suggestions">
                  {exercisePresets.map((preset) => (
                    <div key={preset.label} className="suggestion-group">
                      <span className="suggestion-label">{preset.label}</span>
                      <div className="chip-row">
                        {preset.exercises.map((exercise) => (
                          <button
                            type="button"
                            key={exercise}
                            onClick={() =>
                              setExerciseForm((form) => ({ ...form, name: exercise }))
                            }
                          >
                            {exercise}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="form-actions">
                  <button type="button" className="secondary" onClick={() => setShowExerciseForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="primary">
                    Add exercise
                  </button>
                </div>
              </form>
            )}

            <div className="exercises-grid">
              {currentWorkout?.exercises?.map((exercise) => (
                <div key={exercise.id} className="exercise-card">
                  <div className="exercise-card-header">
                    <div>
                      <h3>{exercise.name}</h3>
                      <span className="exercise-meta">{exercise.category}</span>
                    </div>
                    <div className="exercise-actions">
                      <button type="button" onClick={() => addSet(activeWorkoutId, exercise)}>
                        {setDrafts[exercise.id] ? 'Save set' : '+ Add set'}
                      </button>
                      <button type="button" onClick={() => duplicateLastSet(activeWorkoutId, exercise)}>
                        Copy last
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => removeExercise(activeWorkoutId, exercise.id)}
                        aria-label="Remove exercise"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  {exercise.notes && <p className="exercise-notes">{exercise.notes}</p>}

                  <div className="sets-table">
                    <div className="sets-header">
                      <span>#</span>
                      <span>Weight</span>
                      <span>Reps</span>
                      <span>RPE</span>
                      <span>Rest</span>
                      <span>Volume</span>
                      <span>Status</span>
                      <span></span>
                    </div>
                    {exercise.sets.map((set, index) => (
                      <div key={set.id} className={`set-row ${set.completed ? 'completed' : ''}`}>
                        <span className="set-index">{index + 1}</span>
                        <input
                          type="number"
                          min="0"
                          value={set.weight || ''}
                          onChange={(event) =>
                            updateSetField(activeWorkoutId, exercise.id, set.id, 'weight', event.target.value)
                          }
                        />
                        <input
                          type="number"
                          min="0"
                          value={set.reps || ''}
                          onChange={(event) =>
                            updateSetField(activeWorkoutId, exercise.id, set.id, 'reps', event.target.value)
                          }
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={set.rpe ?? ''}
                          onChange={(event) =>
                            updateSetField(activeWorkoutId, exercise.id, set.id, 'rpe', event.target.value)
                          }
                        />
                        <input
                          type="number"
                          min="0"
                          value={set.rest ?? ''}
                          onChange={(event) =>
                            updateSetField(activeWorkoutId, exercise.id, set.id, 'rest', event.target.value)
                          }
                        />
                        <span className="set-volume">{(set.volume || 0).toLocaleString()}</span>
                        <button
                          type="button"
                          className={`status-button ${set.completed ? 'complete' : ''}`}
                          onClick={() => toggleSetCompletion(activeWorkoutId, exercise.id, set.id)}
                        >
                          {set.completed ? 'Done' : 'Pending'}
                        </button>
                        <button
                          type="button"
                          className="ghost"
                          onClick={() => deleteSet(activeWorkoutId, exercise.id, set.id)}
                          aria-label="Delete set"
                        >
                          ✕
                        </button>
                      </div>
                    ))}

                    {setDrafts[exercise.id] && (
                      <div className="set-draft">
                        <span className="set-index">New</span>
                        <input
                          type="number"
                          min="0"
                          value={setDrafts[exercise.id].weight}
                          onChange={(event) => updateSetDraft(exercise.id, 'weight', event.target.value)}
                          placeholder="lbs"
                        />
                        <input
                          type="number"
                          min="0"
                          value={setDrafts[exercise.id].reps}
                          onChange={(event) => updateSetDraft(exercise.id, 'reps', event.target.value)}
                          placeholder="reps"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={setDrafts[exercise.id].rpe}
                          onChange={(event) => updateSetDraft(exercise.id, 'rpe', event.target.value)}
                          placeholder="RPE"
                        />
                        <input
                          type="number"
                          min="0"
                          value={setDrafts[exercise.id].rest}
                          onChange={(event) => updateSetDraft(exercise.id, 'rest', event.target.value)}
                          placeholder="sec"
                        />
                        <input
                          type="text"
                          value={setDrafts[exercise.id].notes}
                          onChange={(event) => updateSetDraft(exercise.id, 'notes', event.target.value)}
                          placeholder="Notes"
                        />
                        <div className="draft-actions">
                          <button type="button" onClick={() => addSet(activeWorkoutId, exercise)}>
                            Log set
                          </button>
                          <button
                            type="button"
                            className="ghost"
                            onClick={() =>
                              setSetDrafts((drafts) => {
                                const { [exercise.id]: _removed, ...rest } = drafts;
                                return rest;
                              })
                            }
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {exercise.sets.length === 0 && !setDrafts[exercise.id] && (
                      <div className="empty-state">No sets logged yet.</div>
                    )}
                  </div>
                </div>
              ))}

              {(!currentWorkout?.exercises || currentWorkout.exercises.length === 0) && !showExerciseForm && (
                <div className="empty-exercises">
                  <p>No exercises added yet. Tap “Add exercise” to build your plan.</p>
                </div>
              )}
            </div>

            <div className="notes-card">
              <div className="notes-header">
                <h3>Session notes</h3>
                <button type="button" onClick={saveNotes} className="secondary">
                  Save
                </button>
              </div>
              <textarea
                value={sessionNotesDraft}
                onChange={(event) => setSessionNotesDraft(event.target.value)}
                placeholder="How did today feel? Any adjustments for next time?"
                rows={4}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GymPage;

