param([string]$Path = 'index.html')

$script:liveCompactHtml = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $Path).Path).Replace("`r`n", "`n")

function Replace-Once([string]$Before, [string]$After) {
 $Before = $Before.Replace("`r`n", "`n")
 $After = $After.Replace("`r`n", "`n")
 $offset = $script:liveCompactHtml.IndexOf($Before, [StringComparison]::Ordinal)
 if ($offset -lt 0) { throw "Live patch could not find anchor: $Before" }
 $script:liveCompactHtml = $script:liveCompactHtml.Remove($offset, $Before.Length).Insert($offset, $After)
}

function Remove-Block([string]$Start, [string]$End) {
 $first = $script:liveCompactHtml.IndexOf($Start, [StringComparison]::Ordinal)
 if ($first -lt 0) { throw "Live patch could not find block start: $Start" }
 $last = $script:liveCompactHtml.IndexOf($End, $first, [StringComparison]::Ordinal)
 if ($last -lt 0) { throw "Live patch could not find block end: $End" }
 $script:liveCompactHtml = $script:liveCompactHtml.Remove($first, $last - $first)
}

$categoryStrip = @'
    <div class="live-topic-strip">
     <div id="tabs" class="tabs" role="group" aria-label="Question categories"></div>
     <button id="liveVerificationTab" class="tab" type="button" aria-pressed="false" title="Open resume claim verification questions and shared notes">Verification</button>
    </div>
'@
Replace-Once ($categoryStrip + "`n") ''
$timerMarkup = @'
    <div class="row timer-controls">
     <span id="timerDisplay" class="muted">00:00 elapsed</span><span id="timerWarning" class="hint" role="status"></span>
     <button class="btn small" id="timerToggle" type="button">Start timer</button><button class="btn small quiet" id="timerReset" type="button" disabled>Reset timer</button>
    </div>
'@
Replace-Once $timerMarkup $categoryStrip

Replace-Once 'let timerElapsedMs=0,timerStartedAt=null,timerInterval=null;' ''
Remove-Block 'function formatClock(milliseconds){' 'function getInterviewQuestionReview(index){'
Replace-Once @'
 return timerStartedAt!==null||timerElapsedMs>0||$('sessionNotes').value.trim()||
'@ @'
 return $('sessionNotes').value.trim()||
'@
Replace-Once " clearInterviewTimer();`n" ''
Replace-Once "discard its notes, timer, and review progress" "discard its notes and review progress"
Replace-Once "  'Elapsed: '+formatClock(currentElapsedMs())," '  '
Replace-Once @'
   interviewerNotes:$('sessionNotes').value,
   elapsedMilliseconds:currentElapsedMs()
'@ @'
   interviewerNotes:$('sessionNotes').value
'@
Replace-Once 'categoryTabsVisible,distractionFree,monochrome,spacedPhrases,timerElapsedMs,timerStartedAt,' 'categoryTabsVisible,distractionFree,monochrome,spacedPhrases,'
Remove-Block ' timerElapsedMs=Number.isFinite(live.timerElapsedMs)' ' applyView();'
Remove-Block " timerToggle:['◷'" " listMode:"
Replace-Once @'
$('tabs').before(categoryToggle);
'@ @'
$('listMode').before(categoryToggle);
'@
Replace-Once @'
 $('progressLabel').textContent=asked+' asked · '+skipped+' skipped · '+pending+' pending · '+(asked+skipped)+' of '+total+' processed';
 const ring=$('liveProgressRing');
'@ @'
 const ring=$('liveProgressRing');
 ring.title=(asked+skipped)+' of '+total+' questions processed';
 $('progressLabel').textContent=asked+' asked · '+skipped+' skipped · '+pending+' pending';
'@
Replace-Once '  caption.textContent=label;' @'
  caption.textContent=label;
  if(button.classList.contains('tab'))button.style.setProperty('--topic-asked',(asked/total*100)+'%');
'@
Replace-Once @'
function selectLiveCategory(topic){
 liveVerificationMode=false;
 activeCategory=topic;
 readerIndex=0;
 hidePrivate();
 applyView();
}
'@ @'
function selectLiveCategory(topic){
 liveVerificationMode=false;
 activeCategory=topic;
 readerIndex=0;
 hidePrivate();
 applyView();
 if(window.scrollY>0)window.scrollTo(0,0);
}
'@

Replace-Once '.live-metrics{display:grid;grid-template-columns:minmax(180px,1fr) minmax(0,2fr);gap:8px 20px;margin-block:8px}' '.live-metrics{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:6px 12px;margin-block:4px}'
Replace-Once ".timer-controls{align-content:flex-start;font-variant-numeric:tabular-nums}`n.timer-controls .hint{margin:0}`n" ''
Replace-Once '.live-heading,.live-metrics,.live-categories,.session-review,#hideAnswers' '.live-heading,.live-metrics,.topic-progress,.live-filter-options,.session-review,#hideAnswers'
Replace-Once '.live-dashboard{padding:8px 12px;' '.live-dashboard{padding:6px 8px;'
Replace-Once '.live-progress-summary{display:flex;align-items:center;gap:10px;min-width:0}' '.live-progress-summary{display:flex;align-items:center;gap:7px;min-width:0;font-size:13px}'
Replace-Once '.live-progress-summary .plan-donut{flex:none;width:60px;margin:0;font-size:14px}' '.live-progress-summary .plan-donut{flex:none;width:38px;margin:0;font-size:12px}'
Replace-Once '.live-dashboard .hint{margin-top:2px}' '.live-dashboard :is(.hint,.muted){margin:0;font-size:12px;line-height:1.3}'
Replace-Once ' @media(max-width:600px){.live-dashboard{gap:6px}.live-progress-summary .plan-donut{width:48px}.live-dashboard .timer-controls{gap:5px}}' ''
Replace-Once '.live-toolbar .tabs{display:flex;flex-wrap:nowrap;overflow:auto;padding:4px 3px 6px;max-height:none}' '.live-toolbar .tabs{display:flex;flex-wrap:nowrap;overflow:auto;padding:3px;max-height:none;border:0}'
Replace-Once '.live-topic-strip{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:6px}' @'
.live-topic-strip{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;min-width:0}
 .live-topic-strip:has(#tabs[hidden]){grid-template-columns:auto;justify-content:start}
 .live-topic-strip .tab{position:relative;overflow:hidden;line-height:1.35}
 .live-topic-strip #tabs .tab::after{content:'';position:absolute;inset:auto auto 0 0;height:2px;width:var(--topic-asked,0%);background:#34a853}
 .reader-controls .category-toggle{margin:0}
 @media(max-width:600px){
  .live-dashboard{padding-right:8px}
  .live-progress-summary{padding-right:40px}
 }
'@

[IO.File]::WriteAllText((Resolve-Path -LiteralPath $Path).Path,$script:liveCompactHtml)
