'use client';

import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';

interface Person {
  id: string;
  name: string | null;
  username: string | null;
  image: string | null;
  bio: string | null;
}

export function FollowersPage() {
  const [users, setUsers] = useState<Person[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => {
      void fetch(`/api/follows/followers?q=${encodeURIComponent(query)}&pageSize=50`)
        .then((response) => response.ok ? response.json() : Promise.reject())
        .then((data: {items: Person[]}) => setUsers(data.items))
        .finally(() => setLoading(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const removeFollower = async (userId: string) => {
    const response = await fetch(`/api/follows/${userId}/follower`, {method: 'DELETE'});
    if (response.ok) setUsers((current) => current.filter((user) => user.id !== userId));
  };

  return (
    <ConnectionList
      title="Followers"
      subtitle="People who follow your account."
      query={query}
      setQuery={setQuery}
      users={users}
      loading={loading}
      actionLabel="Remove"
      onAction={removeFollower}
    />
  );
}

export function FollowingPage() {
  const [accepted, setAccepted] = useState<Person[]>([]);
  const [pending, setPending] = useState<Array<{id: string; user: Person}>>([]);
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    void fetch('/api/follows/following')
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data: {accepted: Person[]; pending: Array<{id: string; user: Person}>}) => {
        setAccepted(data.accepted);
        setPending(data.pending);
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);
  const unfollow = async (userId: string) => {
    const response = await fetch(`/api/follows/${userId}`, {method: 'DELETE'});
    if (response.ok) load();
  };
  const cancelRequest = async (requestId: string) => {
    const response = await fetch(`/api/follows/requests/${requestId}`, {method: 'DELETE'});
    if (response.ok) load();
  };
  if (loading) return <ConnectionSkeleton />;
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6">
      <ConnectionList title="Following" subtitle="Accounts you follow." users={accepted} actionLabel="Unfollow" onAction={unfollow} />
      <section>
        <h2 className="mb-3 text-lg font-semibold">Pending requests</h2>
        {pending.length === 0 ? <p className="text-sm text-slate-500">No pending requests.</p> : (
          <div className="space-y-3">{pending.map((request) => (
            <PersonCard
              key={request.id}
              person={request.user}
              status="Requested"
              actionLabel="Cancel"
              onAction={() => void cancelRequest(request.id)}
            />
          ))}</div>
        )}
      </section>
    </div>
  );
}

export function FollowRequestsPage() {
  const [incoming, setIncoming] = useState<Array<{id: string; user: Person}>>([]);
  const [sent, setSent] = useState<Array<{id: string; user: Person}>>([]);
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/follows/requests/incoming').then((response) => response.json()),
      fetch('/api/follows/requests/sent').then((response) => response.json()),
    ]).then(([incomingData, sentData]: [{requests: Array<{id: string; user: Person}>}, {requests: Array<{id: string; user: Person}>}]) => {
      setIncoming(incomingData.requests);
      setSent(sentData.requests);
    }).finally(() => setLoading(false));
  };
  useEffect(load, []);
  const act = async (requestId: string, action: 'accept' | 'reject') => {
    await fetch(`/api/follows/requests/${requestId}/${action}`, {method: 'PATCH'});
    load();
  };
  const cancel = async (requestId: string) => {
    await fetch(`/api/follows/requests/${requestId}`, {method: 'DELETE'});
    load();
  };
  if (loading) return <div className="mx-auto max-w-3xl px-4 py-6"><ConnectionSkeleton /></div>;
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6">
      <div><h1 className="text-2xl font-bold">Follow Requests</h1><p className="text-sm text-slate-500">Manage incoming and sent requests.</p></div>
      <section className="space-y-3"><h2 className="font-semibold">Incoming</h2>
        {incoming.length === 0 ? <p className="text-sm text-slate-500">No incoming requests.</p> : incoming.map((request) => (
          <div key={request.id} className="flex items-center gap-3 rounded-xl border p-3 dark:border-slate-800">
            <Avatar name={request.user.name ?? request.user.username ?? 'User'} src={request.user.image ?? undefined} size="lg" />
            <div className="min-w-0 flex-1"><p className="font-semibold">{request.user.name}</p><p className="text-xs text-slate-500">@{request.user.username}</p></div>
            <Button size="sm" onClick={() => void act(request.id, 'accept')}>Accept</Button>
            <Button size="sm" variant="outline" onClick={() => void act(request.id, 'reject')}>Reject</Button>
          </div>
        ))}
      </section>
      <section className="space-y-3"><h2 className="font-semibold">Sent</h2>
        {sent.length === 0 ? <p className="text-sm text-slate-500">No sent requests.</p> : sent.map((request) => (
          <div key={request.id} className="flex items-center gap-3 rounded-xl border p-3 dark:border-slate-800">
            <Avatar name={request.user.name ?? request.user.username ?? 'User'} src={request.user.image ?? undefined} size="lg" />
            <div className="min-w-0 flex-1"><p className="font-semibold">{request.user.name}</p><p className="text-xs text-slate-500">Requested</p></div>
            <Button size="sm" variant="outline" onClick={() => void cancel(request.id)}>Cancel Request</Button>
          </div>
        ))}
      </section>
    </div>
  );
}

function ConnectionList({title, subtitle, query = '', setQuery, users, loading, actionLabel, onAction}: {
  title: string;
  subtitle: string;
  query?: string;
  setQuery?: (value: string) => void;
  users: Person[];
  loading?: boolean;
  actionLabel?: string;
  onAction?: (userId: string) => void | Promise<void>;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <div><h1 className="text-2xl font-bold">{title}</h1><p className="text-sm text-slate-500">{subtitle}</p></div>
      {setQuery && <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or username" className="h-10 w-full rounded-lg border border-slate-200 px-3 dark:border-slate-700 dark:bg-[#0B1426]" />}
      {loading ? <ConnectionSkeleton /> : users.length === 0 ? <p className="rounded-xl border p-8 text-center text-sm text-slate-500">No users found.</p> : (
        <div className="space-y-3">{users.map((person) => <PersonCard key={person.id} person={person} actionLabel={actionLabel} onAction={onAction ? () => onAction(person.id) : undefined} />)}</div>
      )}
    </div>
  );
}

function PersonCard({person, status, actionLabel, onAction}: {
  person: Person;
  status?: string;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
      <Avatar name={person.name ?? person.username ?? 'User'} src={person.image ?? undefined} size="lg" />
      <div className="min-w-0 flex-1"><p className="truncate font-semibold">{person.name}</p><p className="truncate text-xs text-slate-500">@{person.username}</p>{person.bio && <p className="truncate text-xs text-slate-500">{person.bio}</p>}</div>
      {status && <span className="text-xs text-slate-500">{status}</span>}
      {actionLabel && onAction && (
        <Button size="sm" variant="outline" onClick={() => void onAction()}>{actionLabel}</Button>
      )}
      <Link to={`/profile/${person.id}`}><Button size="sm" variant="outline">View Profile</Button></Link>
    </div>
  );
}

function ConnectionSkeleton() {
  return <div className="space-y-3">{[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />)}</div>;
}
