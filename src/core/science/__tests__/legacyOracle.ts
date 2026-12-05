/* eslint-disable */
// @ts-nocheck
/**
 * TEST ORACLE — near-verbatim copies of the original Angular algorithms (InefFront-master), only adapted
 * from component methods to plain functions. Used exclusively to verify that the new scientific module
 * reproduces the original behaviour. Do NOT use in application code.
 *
 * Input objects follow the original Mongo document shape: identifier, birthDate (ISO), createdAt,
 * GES/CATCH/NATGEN arrays, difficulty, gesObservations, lang, gender, ...
 */

// details.component.ts:110-183
export function oracleCategorize(activity, responsesIn) {
  const responses = responsesIn.map((r) => ({ ...r }));
  const responseGroups = new Map();
  responses.forEach((res) => {
    const date = new Date(res.birthDate);
    const dateString = date.getFullYear().toString() + (date.getMonth() + 1).toString() + date.getDate().toString();
    const key = res.identifier + dateString;
    if (!responseGroups.has(key)) responseGroups.set(key, []);
    responseGroups.get(key).push(res);
  });
  const maxSessions = activity.sessions || 1;
  responseGroups.forEach((group) => {
    group.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
    const counts = { GES: 0, CATCH: 0, NATGEN: 0 };
    group.forEach((res) => {
      const statuses = new Set();
      let isDiscarded = false;
      if (res.GES && res.GES.length > 0) {
        counts.GES++;
        if (counts.GES <= 2 * maxSessions) {
          const sessionNum = Math.ceil(counts.GES / 2);
          const isPre = counts.GES % 2 === 1;
          statuses.add(isPre ? `PRE-S${sessionNum}` : `POST-S${sessionNum}`);
        } else isDiscarded = true;
      }
      if (res.CATCH && res.CATCH.length > 0) {
        counts.CATCH++;
        if (counts.CATCH <= 2) statuses.add(counts.CATCH % 2 === 1 ? `PRE` : `POST`);
        else isDiscarded = true;
      }
      if (res.NATGEN && res.NATGEN.length > 0) {
        counts.NATGEN++;
        if (counts.NATGEN <= 2) statuses.add(counts.NATGEN % 2 === 1 ? `PRE` : `POST`);
        else isDiscarded = true;
      }
      res.statusV2 = isDiscarded ? 'DISCARDED' : statuses.size > 0 ? Array.from(statuses).join(', ') : '';
    });
  });
  return new Map(responses.map((r) => [r._id, r.statusV2]));
}

// result-details.component.ts:276-548
export function oracleResults(responses) {
  const responsesMap = {};
  const R = { GES: { D1pre: 0, D1post: 0, D2pre: 0, D2post: 0 }, E: { pre: [0, 0, 0, 0, 0], post: [0, 0, 0, 0, 0] },
    C: { pre: [0, 0, 0, 0], post: [0, 0, 0, 0] }, N: { pre: [0, 0, 0], post: [0, 0, 0] } };
  let GESPreCount = 0, GESPostCount = 0, CATCHPreCount = 0, CATCHPostCount = 0, NATGENPreCount = 0, NATGENPostCount = 0;
  responses.forEach((response) => {
    const date = new Date(response.birthDate);
    const dateString = date.getFullYear().toString() + date.getMonth().toString() + date.getDay().toString();
    const k = response.identifier + dateString;
    if (!responsesMap[k]) responsesMap[k] = { responses: [{ ...response }] };
    else responsesMap[k].responses.push({ ...response });
  });
  let gesSingle = 0, gesTotal = 0, catchSingle = 0, catchTotal = 0, natgenSingle = 0, natgenTotal = 0;
  for (const value of Object.values(responsesMap)) {
    let hasGES = false, hasCATCH = false, hasNATGEN = false, gesCount = 0, catchCount = 0, natgenCount = 0;
    value.responses.forEach((r) => {
      if (r.GES && r.GES.length) { hasGES = true; gesCount++; }
      if (r.CATCH && r.CATCH.length) { hasCATCH = true; catchCount++; }
      if (r.NATGEN && r.NATGEN.length) { hasNATGEN = true; natgenCount++; }
    });
    if (hasGES) { gesTotal++; if (gesCount === 1) gesSingle++; }
    if (hasCATCH) { catchTotal++; if (catchCount === 1) catchSingle++; }
    if (hasNATGEN) { natgenTotal++; if (natgenCount === 1) natgenSingle++; }
  }
  const isGESPostOnly = gesTotal > 0 && gesSingle / gesTotal >= 0.8;
  const isCATCHPostOnly = catchTotal > 0 && catchSingle / catchTotal >= 0.8;
  const isNATGENPostOnly = natgenTotal > 0 && natgenSingle / natgenTotal >= 0.8;
  for (const [key, value] of Object.entries(responsesMap)) {
    const all = value.responses;
    all.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
    all.forEach((response) => {
      if (response.CATCH.length) {
        if (isCATCHPostOnly && responsesMap[key].responses.filter((r) => r.CATCH && r.CATCH.length).length === 1) responsesMap[key].postCATCH = response.CATCH;
        else if (responsesMap[key].preCATCH === undefined) responsesMap[key].preCATCH = response.CATCH;
        else responsesMap[key].postCATCH = response.CATCH;
      }
      if (response.NATGEN.length) {
        if (isNATGENPostOnly && responsesMap[key].responses.filter((r) => r.NATGEN && r.NATGEN.length).length === 1) responsesMap[key].postNATGEN = response.NATGEN;
        else if (responsesMap[key].preNATGEN === undefined) responsesMap[key].preNATGEN = response.NATGEN;
        else responsesMap[key].postNATGEN = response.NATGEN;
      }
      if (response.GES.length) {
        if (responsesMap[key].GES === undefined) responsesMap[key].GES = [response.GES];
        else responsesMap[key].GES.push(response.GES);
      }
    });
    if (responsesMap[key].GES && responsesMap[key].GES.length % 2) {
      if (!(isGESPostOnly && responsesMap[key].GES.length === 1)) responsesMap[key].GES.pop();
    }
  }
  const addG = (resp, pre) => {
    const t = pre ? 'pre' : 'post';
    R.GES['D1' + t] += resp[0];
    R.GES['D2' + t] += resp[1] / 4; R.GES['D2' + t] += resp[2] / 4; R.GES['D2' + t] += resp[3] / 4; R.GES['D2' + t] += resp[4] / 4;
    for (let i = 0; i < 5; i++) R.E[t][i] += resp[i];
  };
  for (const [, value] of Object.entries(responsesMap)) {
    if (value.GES) {
      if (isGESPostOnly && value.GES.length === 1) { addG(value.GES[0], false); GESPostCount++; }
      else value.GES.forEach((r, i) => { if (i % 2 === 0) { addG(r, true); GESPreCount++; } else { addG(r, false); GESPostCount++; } });
    }
    const c = (arr, t) => {
      R.C[t][0] += (arr[11] + 1) / 4 + (arr[8] + 1) / 4 + (arr[6] + 1) / 4 + (arr[13] + 1) / 4;
      R.C[t][1] += (arr[5] + 1) / 5 + (arr[1] + 1) / 5 + (arr[9] + 1) / 5 + (arr[14] + 1) / 5 + (arr[16] + 1) / 5;
      R.C[t][2] += (arr[2] + 1) / 6 + (arr[10] + 1) / 6 + (arr[12] + 1) / 6 + (arr[0] + 1) / 6 + (arr[17] + 1) / 6 + (arr[15] + 1) / 6;
      R.C[t][3] += (arr[4] + 1) / 4 + (arr[18] + 1) / 4 + (arr[3] + 1) / 4 + (arr[7] + 1) / 4;
    };
    if (isCATCHPostOnly || (value.preCATCH && value.postCATCH)) {
      if (value.preCATCH) { c(value.preCATCH, 'pre'); CATCHPreCount++; }
      if (value.postCATCH) { c(value.postCATCH, 'post'); CATCHPostCount++; }
    }
    const n = (arr, t) => {
      R.N[t][0] += (arr[4] + 1) / 5 + (arr[6] + 1) / 5 + (arr[8] + 1) / 5 + (arr[10] + 1) / 5 + (arr[12] + 1) / 5;
      R.N[t][1] += (arr[0] + 1) / 5 + (arr[2] + 1) / 5 + (arr[5] + 1) / 5 + (arr[7] + 1) / 5 + (arr[13] + 1) / 5;
      R.N[t][2] += (5 - (arr[1] + 1)) / 5 + (arr[3] + 1) / 5 + (arr[9] + 1) / 5 + (arr[11] + 1) / 5 + (arr[14] + 1) / 5;
    };
    if (isNATGENPostOnly || (value.preNATGEN && value.postNATGEN)) {
      if (value.preNATGEN) { n(value.preNATGEN, 'pre'); NATGENPreCount++; }
      if (value.postNATGEN) { n(value.postNATGEN, 'post'); NATGENPostCount++; }
    }
  }
  const d = (v, c) => (c ? v / c : 0);
  return {
    ges: { D1pre: d(R.GES.D1pre, GESPreCount), D1post: d(R.GES.D1post, GESPostCount), D2pre: d(R.GES.D2pre, GESPreCount), D2post: d(R.GES.D2post, GESPostCount),
      Epre: R.E.pre.map((v) => d(v, GESPreCount)), Epost: R.E.post.map((v) => d(v, GESPostCount)), n: GESPreCount + GESPostCount },
    catch: { pre: R.C.pre.map((v) => d(v, CATCHPreCount)), post: R.C.post.map((v) => d(v, CATCHPostCount)), n: CATCHPreCount + CATCHPostCount },
    natgen: { pre: R.N.pre.map((v) => d(v, NATGENPreCount)), post: R.N.post.map((v) => d(v, NATGENPostCount)), n: NATGENPreCount + NATGENPostCount },
  };
}

// details.component.ts:250-421 (rows only, `format` ignored)
export function oracleExportSingle(activity, responsesIn) {
  const baseHeaders = ['ID', 'Activity Name', 'Identifier', 'Language', 'Gender', 'Birth Country', 'Birth Date', "Father's birth country", "Mother's birth country", "Mother's Tongue"];
  const studies = { ges: activity.studyObject.includes('GES'), catch: activity.studyObject.includes('social_inclusion'), natgen: activity.studyObject.includes('gender_inequality') };
  const maxSessions = activity.sessions || 1;
  const studyHeaders = [];
  const isSingleGES = maxSessions === 1;
  if (studies.ges) for (let s = 1; s <= maxSessions; s++) {
    const add = (prefix, isPre) => {
      ['Submission', 'Difficulty', 'Joy', 'Rej', 'Sad', 'Ang', 'Fea', 'Observations'].forEach((x) => studyHeaders.push(prefix + x));
      const prefixG = isSingleGES ? (isPre ? 'Pre_G_' : 'Post_G_') : isPre ? `Pre_G_${s}_` : `Post_G_${s}_`;
      studyHeaders.push(prefixG + 'POEM'); studyHeaders.push(prefixG + 'NEEM');
    };
    add(isSingleGES ? 'Pre_' : `Pre_${s}_`, true); add(isSingleGES ? 'Post_' : `Post_${s}_`, false);
  }
  if (studies.catch) ['Pre_', 'Post_'].forEach((p) => { studyHeaders.push(p + 'Submission', p + 'Difficulty'); for (let i = 1; i <= 19; i++) studyHeaders.push(p + 'CATCH_' + i); studyHeaders.push(p + 'F1_C_POINAT', p + 'F2_C_NEINAT', p + 'F3_C_SOCO', p + 'F4_C_BEHE'); });
  if (studies.natgen) ['Pre_', 'Post_'].forEach((p) => { studyHeaders.push(p + 'Submission', p + 'Difficulty'); for (let i = 1; i <= 15; i++) studyHeaders.push(p + 'NATGEN_' + i); studyHeaders.push(p + 'F1_N_SEBE', p + 'F2_N_SEEM', p + 'F3_N_EGAT'); });
  const headers = [...baseHeaders, ...studyHeaders];
  const data = [];
  const groups = new Map();
  responsesIn.forEach((response) => {
    const date = new Date(response.birthDate);
    const key = response.identifier.toLowerCase() + date.getFullYear().toString() + (date.getMonth() + 1).toString() + date.getDate().toString();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(response);
  });
  groups.forEach((responses) => {
    responses.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
    const first = responses[0];
    const rowDict = { ID: first._id, 'Activity Name': activity.name, Identifier: first.identifier.toLowerCase(), Language: first.lang, Gender: first.gender,
      'Birth Country': first.birthCountry.toLowerCase(), 'Birth Date': first.birthDate, "Father's birth country": first.fatherBirthCountry.toLowerCase(),
      "Mother's birth country": first.motherBirthCountry.toLowerCase(), "Mother's Tongue": first.motherTongue.toLowerCase() };
    const processGES = (res, sNum, isPre, isSingle) => {
      const prefix = isSingle ? (isPre ? 'Pre_' : 'Post_') : isPre ? `Pre_${sNum}_` : `Post_${sNum}_`;
      const prefixG = isSingle ? (isPre ? 'Pre_G_' : 'Post_G_') : isPre ? `Pre_G_${sNum}_` : `Post_G_${sNum}_`;
      rowDict[prefix + 'Submission'] = res.createdAt; rowDict[prefix + 'Difficulty'] = res.difficulty;
      const v = (i) => (res.GES && res.GES[i - 1] !== undefined ? res.GES[i - 1] : 0);
      rowDict[prefix + 'Joy'] = v(1); rowDict[prefix + 'Rej'] = v(2); rowDict[prefix + 'Sad'] = v(3); rowDict[prefix + 'Ang'] = v(4); rowDict[prefix + 'Fea'] = v(5);
      rowDict[prefix + 'Observations'] = res.gesObservations || '';
      rowDict[prefixG + 'POEM'] = v(1); rowDict[prefixG + 'NEEM'] = (v(2) + v(3) + v(4) + v(5)) / 4;
    };
    const processCATCH = (res, prefix) => {
      rowDict[prefix + 'Submission'] = res.createdAt; rowDict[prefix + 'Difficulty'] = res.difficulty;
      if (res.CATCH) res.CATCH.forEach((v, i) => (rowDict[prefix + 'CATCH_' + (i + 1)] = v + 1));
      const v = (i) => (res.CATCH && res.CATCH[i - 1] !== undefined ? res.CATCH[i - 1] + 1 : 0);
      rowDict[prefix + 'F1_C_POINAT'] = v(7) + v(9) + v(12) + v(14); rowDict[prefix + 'F2_C_NEINAT'] = v(2) + v(6) + v(10) + v(15) + v(17);
      rowDict[prefix + 'F3_C_SOCO'] = v(1) + v(3) + v(11) + v(13) + v(16) + v(18); rowDict[prefix + 'F4_C_BEHE'] = v(4) + v(5) + v(8) + v(19);
    };
    const processNATGEN = (res, prefix) => {
      rowDict[prefix + 'Submission'] = res.createdAt; rowDict[prefix + 'Difficulty'] = res.difficulty;
      if (res.NATGEN) res.NATGEN.forEach((v, i) => (rowDict[prefix + 'NATGEN_' + (i + 1)] = v + 1));
      const v = (i) => (res.NATGEN && res.NATGEN[i - 1] !== undefined ? res.NATGEN[i - 1] + 1 : 0);
      rowDict[prefix + 'F1_N_SEBE'] = v(5) + v(7) + v(9) + v(11) + (6 - v(13)); rowDict[prefix + 'F2_N_SEEM'] = v(1) + v(3) + v(6) + v(8) + v(14);
      rowDict[prefix + 'F3_N_EGAT'] = v(2) + v(4) + v(10) + (6 - v(12)) + (6 - v(15));
    };
    const t = { GES: 0, CATCH: 0, NATGEN: 0 };
    responses.forEach((res) => {
      if (res.GES && res.GES.length > 0) { t.GES++; if (t.GES <= 2 * activity.sessions) processGES(res, Math.ceil(t.GES / 2), t.GES % 2 === 1, isSingleGES); }
      if (res.CATCH && res.CATCH.length > 0) { t.CATCH++; if (t.CATCH <= 2) processCATCH(res, t.CATCH % 2 === 1 ? 'Pre_' : 'Post_'); }
      if (res.NATGEN && res.NATGEN.length > 0) { t.NATGEN++; if (t.NATGEN <= 2) processNATGEN(res, t.NATGEN % 2 === 1 ? 'Pre_' : 'Post_'); }
    });
    data.push(headers.map((h) => (rowDict[h] !== undefined ? rowDict[h] : '')));
  });
  return { headers, data };
}
