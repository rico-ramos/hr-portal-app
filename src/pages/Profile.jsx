import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Formik, Form, Field } from 'formik';
import axios from 'axios';

export default function Profile() {
  const user = useSelector((s) => s.auth.user);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [resumeStatus, setResumeStatus] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const { data: emps } = await axios.get('http://localhost:4000/employees', { params: { email: user.email } });
        if (mounted) setEmployee(emps[0] || null);
      } catch (e) { setStatus('Failed to load employee info'); }
      finally { if (mounted) setLoading(false); }
    }
    load();
    return () => { mounted = false; }
  }, [user?.email]);

  async function saveBio(newBio) {
    try {
      await axios.patch(`http://localhost:4000/users/${user.id}`, { bio: newBio });
      setStatus('Saved');
    } catch (e) { setStatus('Failed to save'); }
  }

  async function removeBio() {
    try {
      await axios.patch(`http://localhost:4000/users/${user.id}`, { bio: '' });
      setStatus('Removed');
    } catch (e) { setStatus('Failed to remove'); }
  }

  // Optional: persist just the resume file name to the user record.
  async function saveResumeName(name) {
    try {
      await axios.patch(`http://localhost:4000/users/${user.id}`, { resumeName: name });
      setResumeStatus('Saved');
    } catch (e) {
      setResumeStatus('Failed to save');
    }
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-xl border p-5">
        <h2 className="text-xl font-semibold mb-4">My Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div><div className="text-gray-500">Name</div><div className="font-medium">{user?.name || employee?.name || '-'}</div></div>
          <div><div className="text-gray-500">Email</div><div className="font-medium">{user?.email}</div></div>
          <div><div className="text-gray-500">Department</div><div className="font-medium">{employee?.department || '-'}</div></div>
          <div><div className="text-gray-500">Title</div><div className="font-medium">{employee?.title || '-'}</div></div>
          <div><div className="text-gray-500">Start Date</div><div className="font-medium">{employee?.startDate || '-'}</div></div>
        </div>
      </div>

      {/* Bio editor */}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-semibold mb-2">Bio</h3>
        <Formik
          enableReinitialize
          initialValues={{ bio: user?.bio || '' }}
          onSubmit={async (vals, { setSubmitting }) => {
            await saveBio(vals.bio);
            setSubmitting(false);
          }}
        >
          {({ isSubmitting }) => (
            <Form className="space-y-3">
              <Field
                as="textarea"
                name="bio"
                rows="5"
                placeholder="Tell us about yourself..."
                className="w-full border rounded-md px-3 py-2"
              />
              <div className="flex items-center gap-3">
                <button disabled={isSubmitting} className="px-4 py-2 rounded-md bg-black text-white">Save</button>
                <button type="button" onClick={removeBio} className="px-3 py-2 rounded-md border">Remove</button>
              </div>
              {status && <p className="text-sm text-gray-600">{status}</p>}
            </Form>
          )}
        </Formik>
      </div>

      {/* Resume upload (visible to all). Non-functional upload; stores filename only. */}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-semibold mb-2">Resume</h3>
        <Formik
          enableReinitialize
          initialValues={{ resumeName: user?.resumeName || '' }}
          onSubmit={async (vals, { setSubmitting }) => {
            // purely optional persistence — saves filename only
            await saveResumeName(vals.resumeName);
            setSubmitting(false);
          }}
        >
          {({ isSubmitting, values, setFieldValue }) => (
            <Form className="space-y-3">
              <div>
                <label className="block text-sm">Upload resume (filename only)</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="mt-1 w-full border rounded-md px-3 py-2 bg-white"
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0];
                    setFieldValue('resumeName', file ? file.name : '');
                  }}
                />
                {values.resumeName && (
                  <p className="text-xs text-gray-600 mt-1">Selected: {values.resumeName}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Note: This demo does not upload files. Only the selected filename is retained.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button disabled={isSubmitting} className="px-4 py-2 rounded-md bg-black text-white">
                  Save filename
                </button>
                <button
                  type="button"
                  onClick={() => { setFieldValue('resumeName', ''); setResumeStatus('Cleared'); }}
                  className="px-3 py-2 rounded-md border"
                >
                  Clear
                </button>
              </div>
              {resumeStatus && <p className="text-sm text-gray-600">{resumeStatus}</p>}
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}
