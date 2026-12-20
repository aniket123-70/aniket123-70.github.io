// Each record pairs a retrieval document with explicit review criteria and a reference answer.
export const bank = [
  [
    'ASP.NET Core',
    'A checkout request times out. How do you prevent a retry from creating two orders?',
    'api rest http asp.net core web services microservices orders payments retries idempotency backend',
    'An idempotency key|idempoten|request id|request key',
    'A database guarantee|unique|constraint|transaction|atomic',
    'Replaying a result|original|replay|stored response|same result|existing|saved response',
    'I would give each checkout an idempotency key, enforce a unique constraint on the customer and key, then store the order and the response in one transaction. A retry returns the original response. I would test two simultaneous requests with the same key.',
  ],
  [
    'SQL Server',
    'A search endpoint slows down as the orders table grows. How would you investigate?',
    'sql server database query indexes performance optimization tuning relational stored procedures',
    'Measure the slow query|execution plan|query store|logical reads|actual plan',
    'Index design|index|covering',
    'Verify the change|compar|measure|benchmark|before|p95|latency',
    'I would capture the actual execution plan and logical reads for typical parameters. I would test an index matching the filter and sort order, compare p95 latency and check its write cost.',
  ],
  [
    'React',
    'Two searches finish out of order. How do you stop the older response from replacing the latest results?',
    'react frontend hooks state typescript javascript fetch ui components',
    'Handle request identity|request id|latest|sequence|stale|ignore',
    'Clean up requests|abort|cancel|cleanup|clean up',
    'Reproduce the race|test|delay|slow|reverse',
    'I would use an AbortController in the effect and cancel the previous request in cleanup. I would also ignore stale request IDs. I would test with a delayed first response that finishes last.',
  ],
  [
    'C# async',
    'Why can a web API slow down when developers call .Result on asynchronous methods?',
    'c# csharp dotnet .net async await threading concurrency tasks backend',
    'Explain blocking|block|starvation',
    'Await IO|await|asynchronous',
    'Measure under load|load|latency|thread pool|throughput|queue',
    'Result blocks the request thread while I/O completes and can lead to thread pool starvation. I would await the operation through the call chain and compare throughput and queue length under load.',
  ],
  [
    'EF Core',
    'An endpoint issues a separate database query for every order. What would you change?',
    'ef entity framework core linq orm n+1 query database data access',
    'Diagnose N+1|n+1|per order|lazy load',
    'Shape the query|select|projection|project|include|eager',
    'Check SQL|log|generated sql|query count|round trip|roundtrip',
    'I would enable SQL logging to confirm N+1 lazy loading. I would project just the fields the UI needs with Select and check the query count and payload size for a full page.',
  ],
  [
    'Azure',
    'How would you release a new API version while protecting existing customers?',
    'azure cloud deployment devops ci cd pipeline app service docker deployment slots',
    'Staged release|slot|canary|blue.green|staged',
    'Health signals|health|metric|monitor|error rate',
    'Rollback plan|rollback|roll back|swap back|revert',
    'I would release to an Azure staging slot, run smoke tests and check health signals. After swapping slots I would monitor error rates and swap back on regression. Both versions must work with the database schema.',
  ],
  [
    'AI evaluation',
    'How would you test whether a retrieval assistant gives answers supported by its sources?',
    'rag genai llm ai retrieval model evaluation embeddings vector search generative ai',
    'A reference set|reference|label|gold|test set',
    'Retrieval quality|recall|retriev|rank',
    'Grounded answers|ground|citations|evidence|sources|abstain',
    'I would label a test set with relevant sources, measure recall at five, then check each answer against its cited evidence. I would include unanswerable questions where the assistant should abstain.',
  ],
  [
    'Testing',
    'How would you test that your booking API cannot sell the last seat twice?',
    'xunit nunit tests testing integration qa unit concurrency booking',
    'Real storage|database|sql|container',
    'Concurrent traffic|parallel|concurrent|simultaneous',
    'Verify stored state|assert|exactly one|single|one booking',
    'I would run the API against an isolated SQL container, release concurrent requests at a barrier and assert exactly one confirmation. I would verify the persisted booking and repeat under varied timing.',
  ],
]
const terms = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .match(/[a-z0-9.#+]+/g)
      ?.map((t) => t.replace(/\.$/, ''))
      .filter(Boolean),
  )
export function retrieve(role: string, cv: string) {
  const query = terms(role),
    profile = terms(cv)
  const docs = bank.map((q) => terms(q[2]))
  return bank
    .map((q, i) => {
      const matches = [...docs[i]].filter((w) => query.has(w))
      const weight = matches.reduce(
        (sum, w) =>
          sum +
          Math.log(1 + bank.length / docs.filter((doc) => doc.has(w)).length) *
            (profile.has(w) ? 0.8 : 1),
        0,
      )
      return { q, matches, weight }
    })
    .sort((a, b) => b.weight - a.weight)
}
export function review(q: string[], answer: string) {
  return q.slice(3, 6).map((item) => {
    const [name, ...patterns] = item.split('|')
    return {
      name,
      found: patterns.some((p) =>
        new RegExp('\\b(?:' + p + ')', 'i').test(answer),
      ),
    }
  })
}
