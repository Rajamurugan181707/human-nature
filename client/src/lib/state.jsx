import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { compute, recommend, validate } from '../../../shared/engine.js';
import * as api from './api.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const getUid = () => {
  let u = localStorage.getItem('hn.uid');
  if (!u) { u = crypto.randomUUID(); localStorage.setItem('hn.uid', u); }
  return u;
};
const load = () => { try { return JSON.parse(localStorage.getItem('hn.inputs')); } catch { return null; } };

export function AppProvider({ children }) {
  const [uid] = useState(getUid);
  const [inputs, setInputs] = useState(load);
  const [history, setHistory] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [apiOk, setApiOk] = useState(true);

  const refresh = useCallback(async () => {
    try { setHistory(await api.listAssessments(uid)); setChallenges(await api.listChallenges(uid)); setApiOk(true); } catch { setApiOk(false); }
  }, [uid]);
  useEffect(() => { refresh(); }, [refresh]);

  const result = useMemo(() => (inputs ? compute(inputs) : null), [inputs]);
  const recs = useMemo(() => (inputs ? recommend(inputs, result) : []), [inputs, result]);

  // Returns validation result; saves locally and to the API when valid.
  const submit = async (draft) => {
    const v = validate(draft);
    if (!v.ok) return v;
    setInputs(v.clean);
    localStorage.setItem('hn.inputs', JSON.stringify(v.clean));
    try { await api.saveAssessment(uid, v.clean); await refresh(); } catch { setApiOk(false); }
    return v;
  };
  const removeAssessment = async (id) => { await api.deleteAssessment(uid, id); refresh(); };
  const logChallenge = async (id, daysDone) => { try { await api.setChallenge(uid, id, daysDone); refresh(); } catch { setApiOk(false); } };
  const loadAssessment = (a) => { setInputs(a.inputs); localStorage.setItem('hn.inputs', JSON.stringify(a.inputs)); };

  return <Ctx.Provider value={{ uid, inputs, result, recs, history, challenges, apiOk, submit, removeAssessment, logChallenge, loadAssessment }}>{children}</Ctx.Provider>;
}
