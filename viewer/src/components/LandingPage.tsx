import { createSignal, onMount } from "solid-js";
import TabbedSelector from "./TabbedSelector";
import TerminalBlock from "./TerminalBlock";
import Card from "./Card";
import Footer from "./Footer";
import { IMG_FRAGMENT } from "../utils/constant";
import { TAGLINE, FRAGMENT_PREAMBLE, LANDING_FRAGMENT_NOTE_AFTER_HASH } from "../marketing";
import { truncateUrl } from "../utils/truncateUrl";

const LandingPage = () => {
  const origin = window.location.origin;
  const url = (fragment: string) => `${origin}/${fragment}`;
  const [visible, setVisible] = createSignal(false);
  onMount(() => { document.fonts.ready.then(() => setVisible(true)); });
  return (
    <main class={`min-h-screen flex flex-col items-center justify-center gap-4 p-4 ${visible() ? "animate-fade-in" : "opacity-0"}`}>
      <div class="w-full max-w-2xl space-y-4">
        <div class="flex flex-col items-center gap-1 mb-6">
          <span class="font-brand text-8xl font-bold text-emerald-400 tracking-tight">txtshr</span>
          <a
            href="https://github.com/aren55555/txtshr"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-700 text-slate-400 text-xs hover:border-slate-500 hover:text-slate-200 transition"
          >
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
            Open Source
          </a>
        </div>
        <Card>
          <p class="text-slate-300 text-sm leading-relaxed mb-6">
            {TAGLINE}
          </p>

          <div class="space-y-4">
            <div>
              <h3 class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Install</h3>
              <TabbedSelector tabs={[
                { title: "Mobile", content: (
                  <div class="bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 flex justify-center overflow-hidden">
                    <div class="flex flex-wrap items-start justify-center gap-3">
                      <a href="https://apps.apple.com/us/app/txtshr/id6767940916" target="_blank" rel="noopener noreferrer">
                        <img src="/app-store-badge.svg" alt="Download on the App Store" class="h-10 w-auto" />
                      </a>
                      <a href="https://f-droid.org/packages/run.txtshr.txtshr/" target="_blank" rel="noopener noreferrer">
                        <img src="/f-droid-badge.svg" alt="Get it on F-Droid" class="h-10 w-auto" />
                      </a>
                      <div class="flex flex-col items-center gap-0.5">
                        <a href="https://play.google.com/store/apps/details?id=run.txtshr.txtshr" target="_blank" rel="noopener noreferrer">
                          <img src="/google-play-badge.svg" alt="Get it on Google Play" class="h-10 w-auto" />
                        </a>
                        <p class="text-[10px] text-slate-500 text-center leading-tight w-[135px]">
                          Closed testing.<br />
                          <a href="https://groups.google.com/g/txtshr-testers/c/eqmQhE0Cu00" target="_blank" rel="noopener noreferrer" class="text-violet-400 underline hover:text-violet-300">
                            Request access.
                          </a>
                        </p>
                      </div>
                    </div>
                  </div>
                )},
                { title: "Mac (brew)", content: <TerminalBlock command="brew install aren55555/tap/txtshr" /> },
                { title: "go", content: <TerminalBlock command="go install github.com/aren55555/txtshr/cli@latest" /> },
              ]} />
            </div>
            <div>
              <h3 class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Usage</h3>
              <TabbedSelector tabs={[
                { title: "Share Text", content: <TerminalBlock command='echo "secret message" | txtshr --password demo' highlightBrand output={[<a href={url("#c=6OPN35yaCOBrM5QZ277MYCaSjK9riMZadqyySZtD3A&n=fR4Qm-5soxVwdMhq&s=opMm4nKvC7rs4SYs9S-gag&v=2")} target="_blank" rel="noopener noreferrer" class="underline hover:text-violet-300">{url("#c=6OPN35yaCOBrM5QZ277MYCaSjK9riMZadqyySZtD3A&n=fR4Qm-5soxVwdMhq&s=opMm4nKvC7rs4SYs9S-gag&v=2")}</a>]} /> },
                { title: "Share a File", content: <TerminalBlock command="cat notes.txt | txtshr --password demo" highlightBrand output={[<a href={url("#c=K7_YixVbrH0aqz1fM_lvTnUzPtlMrreNhDmlwG2BZ4GISIo&n=yhksJl0yyT7JEyZp&s=AyU2QcjQwAV75TYiCjImgw&v=2")} target="_blank" rel="noopener noreferrer" class="underline hover:text-violet-300">{url("#c=K7_YixVbrH0aqz1fM_lvTnUzPtlMrreNhDmlwG2BZ4GISIo&n=yhksJl0yyT7JEyZp&s=AyU2QcjQwAV75TYiCjImgw&v=2")}</a>]} /> },
                { title: "Share an Image", content: <TerminalBlock command="base64 photo.jpg | txtshr --password demo -r aren55555/txtshr-renderers/jpeg" highlightBrand output={[<a href={url(IMG_FRAGMENT)} target="_blank" rel="noopener noreferrer" class="underline hover:text-violet-300">{truncateUrl(url(IMG_FRAGMENT))}</a>]} /> },
                { title: "Share a Diagram", content: <TerminalBlock command="cat diagram.mmd | txtshr --password demo -r aren55555/txtshr-renderers/mermaid" highlightBrand output={[<a href={url("#c=iciOQeVdvJlLAwl7_kn167x3InHwHOJvMzcLJtfPCzoVchx2VPXXeQE8hWlrbkiI_GwM5uYUpvkQctY8kr40-8cATwsqsr1RPpWaDQ2s_acDQZZE2geui19WGxbDzxmG6Rcgnt86nzZTL6NDUYUdShYakk2fFDyefaVEeXceheyoIaqNzEyQ3GxNfUdDYcLXlTjKqxstsYXihMz2PiozS9LRka2xt1UfrUD2wBdMQVqsyoM756y6I_QRpoJPfhDk83FBnxJcHkIjl61O0xqc_B_3M5rpskN9irnzB62yy3Q2FbtfpG4IemKI75aoRiT1OGmAV1RLKfT_ilRO4sbYH-C7X90azJ9GcfT0z-xmT4rSSVejif-LY4qLb9iMaGKcqZUNkhCSYcU5IV5vH3qlrpqu5eE81UiDkNIn4rEb7X8229Ch83ZNwUUqFqtgpOVL0jG1szWepz-EWaSaQTrpo9yaYBS786KuunVnn01GrOwbYx6A8561tdVOljqAJWhs6i1SJmITrLGq-mkaDOFFBCiFOysBkss1LI2wy470x0C5JudvNwH9jDZLtxd0Va7HzXGQoK1Sitnxb5412JuAFwZ_5z33b-tc55GLG02iL4N92iLcUBR2xnD8-bn_VdPmD_-pCxFtZZuwgCfAvul7ozA5tnsFHxFfhq5n0hzpHjmgyeJydlxawjh4yYHytNTMY1zRVFQKDyDqlYPrn67z_ivflcQkpodE4IijcSLdnOlfAgtw7_tfrMDUmWvsT6N7vkSO9MQO_oRy3WiDheik6joSGlD41Tg8CIZsCQzmLVlIpT_blGAjgfJz_miyYT7iuilTrdIemiITtx4haskjfkOnu7tepY2P1tpURi5xUotZiPp7FozfEKllrGPeaXDQ6H6Q-_eJE-2N-QFFLwKOFkTBKkGpptmQnyUCzbRoPkYP83zD_Gblj-GWr1sFR33DN7i_5FJ0gd9dDgPXLE8OjKe1eY4ctaJ1AsufHzJEnvrjqs9YHesAbVaDuIwt3ZDjTiBkOdpmzNXMbd0iDoJ_ULe4SKKfdbIDf6yHxvE0Em81oxOBy1FR7AfZK70t3DH5gMOS20x0KvXzjKqrgGHYhhtPk2lF-IFeNL4f8Pio3u5WMRvIL51JN57P7KrtfhDzNUo82kWgeKYekuH-a1_FHVtUr8F1Kb8Y9BT9OB1kAl0GnyOhxTAqI70kNC02utLY8sI1naUBRvrrKXMBMxERY60w7eWu9bonP2eNeLiQqx7GoMlEJalWcNYi6J7exuVhRhXTxXzyo6Si7juUosY-CwP-L1K0-2ZszliZWssQrAv_Xi17wfaGCebi2CWGCv1v0LQTNjSyk_qsvI-l5b6cxAItyZgCOes_M3yt9eoYvHJH5Bd9-ILNs82uZRfLeNjFv4IejDURVDyDyidXH98wj1_wgsYAnM58746EuZf5OWMDU4qIJ0-CjJ8xQjANRAzkBwiZSlVqLyMfWKszo9DHqJnqDyWV-kAskSlDAT5kpwIcdApxHFFKv6l8nlkoCRxsHCKFxAjiCU6ha9dsAfgosubq0IsRmEDvJpYDm-3zXscaAxJjcX4BNmTAYPFCkV3REWrJjmKEhcplA846iOolH2-Dr4OJUJhsOY20XptAOY0fv3unjygjmHi0iX9ux8ePMRd6YMtNr5Yhz34AmrilYdm6xv4tlIPt8GvmsFpuIFRw923qNChjyfR_jRIOD2IKjoYUvUPaF9YzWMkex08UmC8xux6XeqnrdpZawA78VRPM3N-ZoDwfKIgGRfpwE_XmiGjsOSfh_Q&n=QD0FklECngkMBSsy&s=WFsa_xI953m_Sgnm4ygUKQ&v=2&r=aren55555%2Ftxtshr-renderers%2Fmermaid")} target="_blank" rel="noopener noreferrer" class="underline hover:text-violet-300">{truncateUrl(url("#v=2&s=WFsa_xI953m_…&r=aren55555%2Ftxtshr-renderers%2Fmermaid"))}</a>]} /> },
                { title: "No Password", content: <TerminalBlock command='echo "check this out" | txtshr --insecure' highlightBrand output={[<a href={url("#c=Y2hlY2sgdGhpcyBvdXQK&v=0")} target="_blank" rel="noopener noreferrer" class="underline hover:text-violet-300">{url("#c=Y2hlY2sgdGhpcyBvdXQK&v=0")}</a>]} /> },
              ]} />
            </div>
          </div>

          <div class="mt-6 pt-5 border-t border-slate-800">
            <div class="flex items-start gap-3">
              <svg class="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clip-rule="evenodd" />
              </svg>
              <p class="text-sm text-slate-400 leading-relaxed">
                {FRAGMENT_PREAMBLE}<code class="font-mono text-slate-400 bg-slate-800 px-1 rounded">#</code>{LANDING_FRAGMENT_NOTE_AFTER_HASH}
              </p>
            </div>
          </div>
        </Card>
        <div class="flex justify-center">
          <Footer />
        </div>
      </div>
    </main>
  );
}

export default LandingPage;
