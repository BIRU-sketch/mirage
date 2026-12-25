// Offline KTX 1 writer. RGBA8 data enters in row order. Build the entire
// chain from the original texels so quantisation does not accumulate.
#include "bc7enc.h"
#include "bc7decomp.h"
#include "rgbcx.h"
#include <algorithm>
#include <array>
#include <cstdlib>
#include <cstdint>
#include <cmath>
#include <iostream>
#include <vector>

using Texel = std::array<uint8_t, 4>;
static void word(uint32_t v) {
  for (int i=0; i<4; ++i) std::cout.put(static_cast<char>(v >> (8*i)));
}
int main(int argc, char** argv) {
  if (argc != 4) return 1;
  uint32_t w = std::atoi(argv[1]), h = std::atoi(argv[2]);
  const bool bc7 = std::atoi(argv[3])==7;
  if (!w || !h || w>16384 || h>16384 || (w & 3) || (h & 3)) return 2;
  std::vector<Texel> pixels(w*h);
  if (!std::cin.read(reinterpret_cast<char*>(pixels.data()), w*h*4)) return 3;
  if (!bc7) for (const auto& p: pixels) if (p[3]!=255) return 4;
  uint32_t levels=1;
  for (auto n=std::max(w,h); n>1; n>>=1) ++levels;
  const uint32_t stride = bc7 ? 16 : 8;
  std::cout.write("\xABKTX 11\xBB\r\n\x1A\n",12);
  word(0x04030201);
  word(0); word(1); word(0);
  word(bc7?36492:33776); word(bc7?6408:6407);
  word(w); word(h); word(0); word(0); word(1); word(levels); word(0);
  bc7enc_compress_block_init(); rgbcx::init();
  bc7enc_compress_block_params settings;
  bc7enc_compress_block_params_init(&settings);
  bc7enc_compress_block_params_init_linear_weights(&settings);
  settings.m_uber_level = 1;
  for (uint32_t level=0; level<levels; ++level) {
    const int cols=(w+3)/4, rows=(h+3)/4;
    std::vector<uint8_t> encoded(stride*cols*rows);
    uint64_t sum=0, outliers=0, large=0;
    int peak=0;
    #pragma omp parallel for schedule(dynamic, 8) reduction(+:sum,outliers,large) reduction(max:peak)
    for (int j=0; j<rows; ++j) for (int i=0; i<cols; ++i) {
      alignas(16) Texel block[16];
      for (int b=0; b<4; ++b) for (int a=0; a<4; ++a) {
        const auto x=std::min<int>(w-1,i*4+a), y=std::min<int>(h-1,j*4+b);
        block[4*b+a]=pixels[y*w+x];
      }
      uint8_t* dst=encoded.data()+stride*(j*cols+i);
      if (bc7) bc7enc_compress_block(dst,block,&settings);
      else rgbcx::encode_bc1(10,dst,block[0].data(),true,false);
      if (level!=0) continue;
      alignas(16) bc7decomp::color_rgba check[16];
      if (bc7) bc7decomp::unpack_bc7(dst,check);
      else rgbcx::unpack_bc1(dst,check);
      const uint8_t *p=reinterpret_cast<const uint8_t*>(check);
      for (int k=0; k<16; ++k) for (int b=0; b<4; ++b) {
        const int err=std::abs(int(p[k*4+b])-block[k][b]);
        if (b<3) sum+=err*err;
        peak=std::max(peak,err);
        if (err>8) ++outliers;
        if (err>24) ++large;
      }
    }
    if (!level) std::cerr << w << "×" << h << " BC" << (bc7?7:1)
      << " RGB PSNR " << 10*std::log10(double(w)*h*3*255*255/std::max<double>(sum,1))
      << " dB / max " << peak << " / channels >8 " << 25.*outliers/(w*h)
      << "% / >24 " << 25.*large/(w*h) << "%\n";
    word(encoded.size());
    std::cout.write(reinterpret_cast<const char*>(encoded.data()), encoded.size());
    const uint32_t nextW=std::max(1u,w>>1), nextH=std::max(1u,h>>1);
    // Box-filter each footprint exactly, including the 5 to 2 and
    // 3 to 1 transitions in a non-power-of-two chain. Coordinates
    // are integer multiples of the destination texel denominator.
    for (uint32_t y=0; y<nextH; ++y) for (uint32_t x=0; x<nextW; ++x) {
      const auto x0=x*w,x1=x0+w,y0=y*h,y1=y0+h;
      uint64_t scaled[4]={};
      for(uint32_t yy=y0/nextH; yy*nextH<y1; ++yy){
        const auto v=std::min(y1,(yy+1)*nextH)-std::max(y0,yy*nextH);
        for(uint32_t xx=x0/nextW; xx*nextW<x1; ++xx){
          const auto u=std::min(x1,(xx+1)*nextW)-std::max(x0,xx*nextW);
          for(int b=0;b<4;b++)scaled[b]+=uint64_t(pixels[yy*w+xx][b])*u*v;
        }
      }
      for (int b=0; b<4; ++b) pixels[y*nextW+x][b]=(scaled[b]+w*h/2)/(w*h);
    }
    w=nextW; h=nextH;
  }
  return std::cout ? 0 : 5;
}
