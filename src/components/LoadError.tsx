type Props = { message: string; onRetry: () => void }

export default function LoadError({ message, onRetry }: Props) {
  return (
    <div className="card load-error" role="alert">
      <p className="form-error">Couldn't load the latest: {message}</p>
      <button className="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}
