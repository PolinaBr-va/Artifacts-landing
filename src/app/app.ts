import {
  Component,
  ElementRef,
  ViewChild,
  ChangeDetectorRef,
  NgZone,
  ChangeDetectionStrategy,
  OnDestroy,
  AfterViewInit,
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

interface CatalogItem {
  img: string;
  title: string;
  text: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements AfterViewInit, OnDestroy {
  menuOpen = false;

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  items: CatalogItem[] = [
    {
      img: '../assets/images/plant.jpg',
      title: 'Fig. 1 (plant)',
      text: 'Замиоку́лькас — монотипный род растений семейства Ароидные, представленный единственным видом замиокулькас замиели́стный, происходящим из тропической Африки. Название получил из-за схожести листьев с листьями замии. Синонимы: Caladium zamiaefolium Lodd. et al. — Каладиум замиелистный',
    },
    {
      img: '../assets/images/flower.jpg',
      title: 'Fig. 2 (flower)',
      text: 'Горте́нзия — род цветковых растений семейства Гортензиевые, завезены в Европу в начале XIV века для зажиточных слоев, в основном Англии и Франции. Изначально насчитывалось 2 формы — с белой и алой окраской соцветий.',
    },
    {
      img: '../assets/images/leaf.jpg',
      title: 'Fig. 3 (leaf)',
      text: 'Крото́н — род растений семейства Молочайные, включающий в себя более 1200 видов, произрастающих в тропических и субтропических поясах.',
    },
    {
      img: '../assets/images/wood.jpg',
      title: 'Fig. 4 (wood)',
      text: 'Древесная структура растений — это комплексная структура ствола, включающая кору, камбий, заболонь, ядро и сердцевину, которая обеспечивает опору, транспортировку веществ и запас питательных веществ.',
    },
  ];

  currentSlide = 0;
  flkty: any;
  isCarouselActive = false;
  private mobileBreakpoint = 481;
  private resizeTimeout: any;

  @ViewChild('itemsCarousel') carouselRef!: ElementRef<HTMLElement>;

  constructor(private fb: FormBuilder, private zone: NgZone, private cd: ChangeDetectorRef) {
    this._createForm();
    this.resizeHandler = this.resizeHandler.bind(this);
  }

  ngAfterViewInit() {
    this.updateCarouselState();
    window.addEventListener('resize', this.resizeHandler);

    this.zone.runOutsideAngular(() => {
      window.addEventListener('resize', () => {
        this.handleResize();
      });
    });
  }

  ngOnDestroy() {
    this.destroyCarousel();
    window.removeEventListener('resize', this.resizeHandler);
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
  }

  private resizeHandler() {
    this.updateCarouselState();
  }

  private handleResize() {
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }

    this.resizeTimeout = setTimeout(() => {
      if (this.flkty) {
        this.flkty.resize();
        this.flkty.reposition();
      }
    }, 150);
  }

  private updateCarouselState() {
    const isMobile = window.innerWidth <= this.mobileBreakpoint;

    console.log(
      'Window width:',
      window.innerWidth,
      'Is mobile:',
      isMobile,
      'Carousel active:',
      this.isCarouselActive
    );

    if (isMobile && !this.isCarouselActive) {
      console.log('Activating carousel...');
      this.isCarouselActive = true;

      this.cd.detectChanges();

      setTimeout(() => {
        this.safeInitCarousel();
      }, 100);
    }

    if (!isMobile && this.isCarouselActive) {
      console.log('Deactivating carousel...');
      this.isCarouselActive = false;
      this.destroyCarousel();
      this.cd.detectChanges();
    }
  }

  private async safeInitCarousel() {
    if (!this.carouselRef?.nativeElement) {
      console.log('Carousel element not found, retrying...');
      setTimeout(() => this.safeInitCarousel(), 50);
      return;
    }

    const container = this.carouselRef.nativeElement;

    if (container.children.length === 0) {
      console.log('No children in carousel, waiting for render...');
      setTimeout(() => this.safeInitCarousel(), 50);
      return;
    }

    if (this.flkty) {
      this.destroyCarousel();
    }

    await this.waitForImages();

    this.zone.runOutsideAngular(async () => {
      try {
        const Flickity = (await import('flickity')).default;

        console.log('Initializing Flickity...');

        this.flkty = new Flickity(container, {
          wrapAround: true,
          cellAlign: 'center',
          draggable: true,
          prevNextButtons: false,
          pageDots: false,
          contain: true,
          initialIndex: 0,
          imagesLoaded: true,
          percentPosition: false,
          resize: true,
          cellSelector: '.carousel-cell',
          adaptiveHeight: false,

          freeScroll: false,
          setGallerySize: true,
          groupCells: 1,
          selectedAttraction: 0.1,
          friction: 0.8,
        });

        this.flkty.on('change', (index: number) => {
          this.zone.run(() => {
            this.currentSlide = index;
            this.cd.markForCheck();
          });
        });

        setTimeout(() => {
          if (this.flkty) {
            this.flkty.resize();
            this.flkty.reposition();
            console.log('Flickity initialized and resized');
          }
        }, 200);

        window.addEventListener('load', () => {
          if (this.flkty) {
            setTimeout(() => {
              this.flkty.resize();
            }, 300);
          }
        });
      } catch (error) {
        console.error('Error initializing Flickity:', error);
      }
    });
  }

  private destroyCarousel() {
    if (this.flkty) {
      try {
        this.flkty.off('change');
        this.flkty.destroy();
        console.log('Flickity destroyed');
      } catch (e) {
        console.warn('Error destroying Flickity:', e);
      }
      this.flkty = null;
    }
  }

  private waitForImages(): Promise<void> {
    if (!this.carouselRef?.nativeElement) {
      return Promise.resolve();
    }

    const imgs = Array.from(
      this.carouselRef.nativeElement.querySelectorAll('img')
    ) as HTMLImageElement[];

    if (imgs.length === 0) {
      return Promise.resolve();
    }

    return Promise.all(
      imgs.map((img) => {
        if (img.complete) {
          return Promise.resolve();
        }
        return new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve(); // Разрешаем даже при ошибке
        });
      })
    ).then(() => {
      console.log('All images loaded or errored');
    });
  }

  goToSlide(i: number) {
    if (this.flkty) {
      this.flkty.select(i, false, true); // false - без анимации, true - немедленно
    }
  }

  recalculateCarousel() {
    if (this.flkty) {
      this.flkty.resize();
      this.flkty.reposition();
    }
  }

  currentPage = 1;
  pageSize = 1;
  totalPages = 3;

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  sidebar = {
    title: 'Kurische Nehrung 24',
    text: 'Вот вам яркий пример современных тенденций - начало повседневной работы по формированию позиции выявляет срочную потребность методов управления процессами. Есть над чем задуматься: представители современных социальных резервов своевременно верифицированы.',
  };

  helpForm!: FormGroup;

  private _createForm() {
    this.helpForm = this.fb.group({
      name: [
        '',
        [Validators.required, Validators.minLength(2), Validators.pattern(/^[А-Яа-яA-Za-z\s]+$/)],
      ],
      email: ['', [Validators.required, Validators.email]],
    });
  }

  sendForm() {
    if (this.helpForm.valid) {
      console.log(this.helpForm.value);
    }
  }
}
