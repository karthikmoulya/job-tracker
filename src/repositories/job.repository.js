let jobs = [
  {
    id: "1",
    company: "Nike",
    role: "Software Engineer III",
    status: "interview",
    appliedOn: "2026-11-24",
  },
  {
    id: "2",
    company: "Neutrinos",
    role: "Senior Software Engineer",
    status: "interview",
    appliedOn: "2026-11-26",
  },
  {
    id: "3",
    company: "Certinia",
    role: "Senior Software Engineer (Fullstack)",
    status: "rejected",
    appliedOn: "2026-11-16",
  },
];

export const findAll = () => [...jobs];
export const findById = (id) => jobs.find((j) => j.id === id);
export const create = (job) => {
  jobs.push(job);
  return job;
};
export const update = (id, changes) => {
  const job = findById(id);
  if (!job) return undefined;
  Object.assign(job, changes);
  return job;
};
export const remove = (id) => {
  const job = findById(id);
  if (!job) return false;
  jobs = jobs.filter((j) => j.id !== id);
  return true;
};
