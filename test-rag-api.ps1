$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

$token = Read-Host 'Вставь JWT своего пользователя'
$documentId = '06ef1ffd-e789-4bb8-91e8-787f77f01f33'

$body = @{
  question = 'На сколько процентов увеличится лично моя зарплата после освоения машинного обучения?'
} | ConvertTo-Json

$requestParameters = @{
  Method = 'Post'
  Uri = "http://localhost:3001/chat/documents/$documentId/answer"
  Headers = @{ Authorization = "Bearer $token" }
  ContentType = 'application/json; charset=utf-8'
  Body = [System.Text.Encoding]::UTF8.GetBytes($body)
  TimeoutSec = 300
  ErrorAction = 'Stop'
}

$timer = [System.Diagnostics.Stopwatch]::StartNew()
$ragResult = Invoke-RestMethod @requestParameters
$timer.Stop()

$ragResult.answer

$ragResult.retrievedSources |
  Select-Object id, chunkIndex, distance |
  Format-Table -AutoSize

$ragResult.citedSources |
  Select-Object id, chunkIndex |
  Format-Table -AutoSize

"Время всего запроса: $([math]::Round($timer.Elapsed.TotalSeconds, 2)) с"

ollama ps