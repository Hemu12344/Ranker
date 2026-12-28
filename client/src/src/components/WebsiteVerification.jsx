import {
  useEffect,
  useState,
} from 'react'

import {
  ShieldCheck,
  Globe2,
  Copy,
  RefreshCw,
} from 'lucide-react'

import {scheduleEffect} from '../../scheduleEffect.js'
import api from '../services/api'

import '../css/WebsiteVerification.css'

export default function WebsiteVerification({
  businessId,
  website,
  onChange,
}) {
  const [data, setData] = useState(null)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  const [notice, setNotice] = useState('')

  const path =
    `/verifications/business/${businessId}`

  useEffect(() => scheduleEffect(() => {
    let cancelled = false

    setData(null)

    setError('')

    setNotice('')

    if (!businessId || !website) {
      return
    }

    api.get(path)
      .then(response => {
        if (!cancelled) {
          setData(response.data.data)
        }
      })
      .catch(error => {
        if (!cancelled) {
          setError(
            error.response?.data?.message ||
            'Unable to load verification.'
          )
        }
      })

    return () => {
      cancelled = true
    }
  }), [businessId, website, path])

  const execute = async action => {
    setLoading(true)

    setError('')

    setNotice('')

    try {
      const response = action === 'revoke'
        ? await api.delete(path)
        : await api.post(
            `${path}/${action}`
          )

      const result = response.data.data

      setData(result)

      onChange?.(result)

      if (action === 'check') {
        setNotice(
          result.verified
            ? 'Website ownership verified.'
            : 'Matching DNS record not found.'
        )
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
        'Verification request failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  const copy = async value => {
    try {
      await navigator.clipboard.writeText(
        value
      )

      setNotice('Copied to clipboard.')
    } catch {
      setError(
        'Unable to copy. Select the text manually.'
      )
    }
  }

  if (!businessId || !website) {
    return null
  }

  return (
    <section className="wv-card">
      <header className="wv-header">
        <div className="wv-icon">
          {data?.verified
            ? <ShieldCheck size={24} />
            : <Globe2 size={24} />}
        </div>

        <div>
          <h2>Website access</h2>

          <p>
            Public research or verified
            website ownership.
          </p>
        </div>

        <span className={
          `wv-badge ${
            data?.verified
              ? 'wv-verified'
              : ''
          }`
        }>
          {data?.verified
            ? 'Verified website'
            : 'Public research'}
        </span>
      </header>

      <p className="wv-website">
        {website}
      </p>

      {!data?.verified && (
        <p className="wv-note">
          Public research does not require
          ownership verification. Only verify
          websites you own or are authorised
          to manage.
        </p>
      )}

      {error && (
        <p className="wv-error">
          {error}
        </p>
      )}

      {notice && (
        <p className="wv-notice">
          {notice}
        </p>
      )}

      {data &&
        !data.recordValue &&
        !data.verified && (
          <button
            disabled={loading}
            onClick={() =>
              execute('initialize')
            }
          >
            <ShieldCheck size={17} />

            Verify website ownership
          </button>
        )}

      {data?.recordValue &&
        !data.verified && (
          <div className="wv-dns">
            <h3>DNS verification</h3>

            <p>
              Add this TXT record through
              your domain DNS provider.
            </p>

            <label>Record type</label>

            <code>TXT</code>

            <label>Record name</label>

            <div className="wv-record">
              <code>
                {data.recordName}
              </code>

              <button
                onClick={() =>
                  copy(data.recordName)
                }
              >
                <Copy size={15} />
              </button>
            </div>

            <label>Record value</label>

            <div className="wv-record">
              <code>
                {data.recordValue}
              </code>

              <button
                onClick={() =>
                  copy(data.recordValue)
                }
              >
                <Copy size={15} />
              </button>
            </div>

            <button
              disabled={loading}
              onClick={() =>
                execute('check')
              }
            >
              <RefreshCw size={16} />

              {loading
                ? 'Checking DNS...'
                : 'Check verification'}
            </button>
          </div>
        )}

      {data?.verified && (
        <div className="wv-success">
          <ShieldCheck size={20} />

          <div>
            <strong>
              Domain ownership verified
            </strong>

            <p>
              Expires:{' '}
              {new Date(
                data.expiresAt
              ).toLocaleDateString()}
            </p>
          </div>

          <button
            disabled={loading}
            onClick={() =>
              execute('revoke')
            }
          >
            Remove verification
          </button>
        </div>
      )}
    </section>
  )
}